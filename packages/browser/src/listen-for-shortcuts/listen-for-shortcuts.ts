import type { ShortcutPressType } from "../types/shortcut.type.js";
import { isApplePage } from "../utils/platform.util.js";
import {
    matchesPress,
    readShortcut,
    resolveModifiers,
} from "../utils/shortcut.util.js";
import type { ListenForShortcutsArgumentsType } from "./listen-for-shortcuts.type.js";

/** A shortcut and what it runs. */
type WatchedShortcutType = {
    presses: ShortcutPressType[];
    run: (event: KeyboardEvent) => void;
};

/** What is read of the element that had the focus. The page itself has none of it. */
type FocusedElementType = Partial<
    Pick<HTMLInputElement, "tagName" | "type" | "isContentEditable"> &
        Pick<HTMLMediaElement, "controls">
>;

/** A key that was pressed, and the element that had the focus. */
type MadePressType = { event: KeyboardEvent; element: FocusedElementType };

/**
 * Runs a function for each keyboard shortcut, until the returned function is
 * called.
 *
 * While a person types in a field, only Escape, the F keys and shortcuts with
 * Control, Command or Alt run, also those that edit, such as `"mod+a"`; `"?"`
 * and `"g i"` do nothing. Option with a character does nothing there either on a
 * Mac, where it writes: `"alt+l"` is `@` on a German one. A field in a closed
 * shadow root cannot be seen from outside, so shortcuts run there too. Enter and
 * Space also stay with a button or a link that has the focus, and the arrows,
 * Home, End, Page Up and Page Down with a slider or a radio button. A video or
 * audio player that shows its controls keeps those keys and Space.
 *
 * A press that another listener has handled (`preventDefault`) and one that is
 * part of writing Japanese, Chinese or Korean are skipped. A key held down runs
 * its shortcut again and again; check `event.repeat` when once is enough.
 *
 * @throws {ReferenceError} Without a page, as on a server, when `target` is left
 * out.
 * @throws {RangeError} When a name is not a shortcut, or a shortcut is the same
 * as another or finished before the end of it, as `"g"` and `"x"` are in
 * `"g x i"`, so one could never run. They are compared as written: `"mod+k"`
 * beside `"ctrl+k"` is taken, although only one of them can run on Windows.
 * Also when `maximumDelay` is negative or `NaN`.
 * @decision A shortcut that matches by the character does not go before one that
 * matches by the place of the key: of `"shift+/"` and `"shift+_"`, the first one
 * written runs for the `_` of a German keyboard. A sign written as itself, such
 * as `"?"` or `"_"`, is not matched by place.
 *
 * @example
 * const stop = listenForShortcuts({
 *     shortcuts: {
 *         "mod+k": () => openSearch(),
 *         "?": () => showHelp(),
 *         "g i": () => goToInbox(),
 *     },
 * });
 * stop() // the shortcuts no longer run
 * @see {@link matchesShortcut} Checks one event in a handler of your own.
 */
export function listenForShortcuts({
    shortcuts,
    target = document,
    preventsDefault = true,
    maximumDelay = 1000,
    isApple = isApplePage(),
}: ListenForShortcutsArgumentsType): () => void {
    if (!(maximumDelay >= 0)) {
        throw new RangeError(
            `listenForShortcuts: maximumDelay must be 0 or more, received ${maximumDelay}`,
        );
    }

    const watched = Object.entries(shortcuts).map(
        ([shortcut, run]): WatchedShortcutType => ({
            presses: readShortcut("listenForShortcuts", shortcut),
            run,
        }),
    );
    assertReachable(Object.keys(shortcuts), watched);
    const longest = Math.max(...watched.map(({ presses }) => presses.length));
    let recent: MadePressType[] = [];

    /** Adds this press to the recent ones and runs a shortcut they finish. */
    function handleKeyDown(rawEvent: Event): void {
        const event = rawEvent as KeyboardEvent;
        if (
            event.defaultPrevented ||
            event.isComposing ||
            // Safari says only this of the key that ends a composed word.
            event.keyCode === 229 ||
            /^(?:Control|Shift|Alt|AltGraph|Meta|CapsLock)$/.test(event.key)
        ) {
            return;
        }

        const last = recent.at(-1)?.event;
        if (last && event.timeStamp - last.timeStamp > maximumDelay) {
            recent = [];
        }

        // The path is empty once the event is over, so its start is kept.
        const element = event.composedPath()[0] as FocusedElementType;
        recent = [...recent, { event, element }].slice(-longest);

        let isUsed = false;
        let finished: WatchedShortcutType | undefined;
        for (const entry of watched) {
            const { length } = entry.presses;
            const made = countMade(entry.presses, recent, isApple);
            isUsed ||= made > 0;
            if (made === length && length > (finished?.presses.length ?? 0)) {
                finished = entry;
            }
        }

        if (isUsed && preventsDefault) event.preventDefault();
        if (finished === undefined) return;

        recent = [];
        finished.run(event);
    }

    target.addEventListener("keydown", handleKeyDown);

    return () => target.removeEventListener("keydown", handleKeyDown);
}

/**
 * Checks that every shortcut can be reached.
 *
 * @throws {RangeError} When one is the same as another or finished before the
 * end of it.
 */
function assertReachable(
    names: readonly string[],
    watched: readonly WatchedShortcutType[],
): void {
    const texts = watched.map(
        ({ presses }) =>
            ` ${presses.map(({ modifiers, key }) => [...modifiers, key].join("+")).join(" ")} `,
    );
    for (const [index, text] of texts.entries()) {
        const other = texts.findIndex((candidate, position) => {
            const start = candidate.indexOf(text);
            const isLast = start + text.length === candidate.length;

            return (
                position !== index && (start === 0 || (start > 0 && !isLast))
            );
        });
        if (other === -1) continue;

        throw new RangeError(
            `listenForShortcuts: one shortcut must not finish within another, received "${names[index]}" and "${names[other]}"`,
        );
    }
}

/** How many presses of a shortcut, from its first, the recent ones end with. */
function countMade(
    presses: readonly ShortcutPressType[],
    recent: readonly MadePressType[],
    isApple: boolean,
): number {
    for (let start = 0; start < recent.length; start += 1) {
        const isMade = recent
            .slice(start)
            .every(({ event, element }, index) => {
                const press = presses[index];

                return (
                    press !== undefined &&
                    matchesPress({ event, press, isApple }) &&
                    !isKeyOfElement(press, element, isApple)
                );
            });
        if (isMade) return recent.length - start;
    }

    return 0;
}

/** The kinds of `<input>` nothing is typed in. */
const buttonInputs =
    /^(?:button|checkbox|color|file|image|radio|range|reset|submit)$/;

/**
 * Whether the element with the focus needs this press itself: a field to write
 * in, a slider or radio button to move, a player with controls, or a button or
 * link for Enter and Space.
 */
function isKeyOfElement(
    press: ShortcutPressType,
    {
        tagName = "",
        type = "",
        isContentEditable = false,
        controls = false,
    }: FocusedElementType,
    isApple: boolean,
): boolean {
    const held = resolveModifiers(press, isApple);
    // On a Mac, Option with a character writes another one.
    const isCommand =
        held.has("ctrl") ||
        held.has("meta") ||
        (held.has("alt") && !(isApple && /^(?:.|space)$/su.test(press.key)));
    if (isCommand || /^(?:escape|f\d+)$/.test(press.key)) return false;

    const isField =
        isContentEditable ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT" ||
        (tagName === "INPUT" && !buttonInputs.test(type));
    if (isField) return true;
    if (/^(?:arrow|home|end|page)/.test(press.key)) {
        return (
            controls || (tagName === "INPUT" && /^(?:radio|range)$/.test(type))
        );
    }
    if (controls && press.key === "space") return true;

    return (
        (press.key === "enter" || press.key === "space") &&
        // The name of a link in an SVG picture is a small `a`.
        /^(?:a|button|input|summary)$/i.test(tagName)
    );
}

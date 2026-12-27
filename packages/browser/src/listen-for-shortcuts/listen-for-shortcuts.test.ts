// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listenForShortcuts } from "./listen-for-shortcuts.js";
import type { ListenForShortcutsArgumentsType } from "./listen-for-shortcuts.type.js";

let stop = (): void => undefined;

beforeEach(() => {
    document.body.innerHTML = "";
});
afterEach(() => {
    stop();
    vi.restoreAllMocks();
});

/** Listens with a list of the shortcuts that ran. */
function listen(
    names: string[],
    options: Partial<ListenForShortcutsArgumentsType> = {},
): string[] {
    const ran: string[] = [];
    stop = listenForShortcuts({
        shortcuts: Object.fromEntries(
            names.map((name) => [name, () => ran.push(name)]),
        ),
        isApple: false,
        ...options,
    });

    return ran;
}

/** Presses a key on an element and gives the event. */
function press(
    key: string,
    init: KeyboardEventInit & { timeStamp?: number } = {},
    element: EventTarget = document.body,
): KeyboardEvent {
    const { timeStamp, ...rest } = init;
    const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        composed: true,
        ...rest,
    });
    if (timeStamp !== undefined) {
        Object.defineProperty(event, "timeStamp", { value: timeStamp });
    }
    element.dispatchEvent(event);

    return event;
}

/** Adds an element to the page. */
function add(html: string): Element {
    document.body.innerHTML = html;

    return document.body.firstElementChild!;
}

describe("listenForShortcuts", () => {
    it("runs the shortcut that was pressed, with the event", () => {
        const run = vi.fn();
        stop = listenForShortcuts({
            shortcuts: { "mod+k": run, "mod+j": () => expect.unreachable() },
            isApple: false,
        });
        const event = press("k", { ctrlKey: true });

        expect(run).toHaveBeenCalledExactlyOnceWith(event);
        expect(event.defaultPrevented).toBe(true);
        expect(press("x").defaultPrevented).toBe(false);
    });

    it("can leave the action of the browser alone", () => {
        const ran = listen(["mod+s"], { preventsDefault: false });

        expect(press("s", { ctrlKey: true }).defaultPrevented).toBe(false);
        expect(ran).toEqual(["mod+s"]);
    });

    it("does nothing without shortcuts", () => {
        listen([]);

        expect(press("a").defaultPrevented).toBe(false);
    });

    it("hears a key sent to the page itself", () => {
        const ran = listen(["enter"]);
        press("Enter", {}, document);

        expect(ran).toEqual(["enter"]);
    });

    it("stops when asked", () => {
        const ran = listen(["a"]);
        stop();
        press("a");

        expect(ran).toEqual([]);
    });

    it("listens on one element only", () => {
        const target = add("<div><p></p></div>");
        const ran = listen(["a"], { target });
        press("a");
        expect(ran).toEqual([]);

        press("a", {}, target.firstElementChild!);
        expect(ran).toEqual(["a"]);
    });

    it("runs a shortcut of several presses", () => {
        const ran = listen(["g i", "x"]);
        press("g");
        press("Shift", { shiftKey: true });
        press("i");
        expect(ran).toEqual(["g i"]);

        press("g");
        press("x");
        press("i");
        expect(ran).toEqual(["g i", "x"]);

        press("g");
        press("g");
        press("i");
        expect(ran).toEqual(["g i", "x", "g i"]);
    });

    it("starts over after a shortcut has run", () => {
        const ran = listen(["g g"]);
        for (let count = 0; count < 3; count += 1) press("g");
        expect(ran).toEqual(["g g"]);

        press("g");
        expect(ran).toEqual(["g g", "g g"]);
    });

    it.each([
        ["g g i", "g g g i"],
        ["g i g o", "g i g i g o"],
    ])("finds %j at the end of %j", (shortcut, keys) => {
        const ran = listen([shortcut]);
        for (const key of keys.split(" ")) press(key);

        expect(ran).toEqual([shortcut]);
    });

    it("stops the browser's action for each press of a shortcut", () => {
        listen(["g i"]);

        expect(press("g").defaultPrevented).toBe(true);
        expect(press("i").defaultPrevented).toBe(true);
        expect(press("i").defaultPrevented).toBe(false);
    });

    it("lets the longer of two finished shortcuts run", () => {
        const ran = listen(["i", "g i"]);
        press("g");
        press("i");
        press("i");

        expect(ran).toEqual(["g i", "i"]);
    });

    it("lets a digit alone run before a shortcut written earlier", () => {
        const ran = listen(["&", "1"]);
        press("&", { code: "Digit1" });

        expect(ran).toEqual(["1"]);
    });

    it.each([
        [["shift+/", "shift+_"], "shift+/"],
        [["shift+_", "shift+/"], "shift+_"],
        [["?", "_"], "_"],
    ])("runs of %j for a German _ only %j", (names, expected) => {
        const ran = listen(names);
        press("_", { code: "Slash", shiftKey: true });

        expect(ran).toEqual([expected]);
    });

    it("runs again and again for a key held down", () => {
        const ran = listen(["a"]);
        press("a");
        press("a", { repeat: true });

        expect(ran).toEqual(["a", "a"]);
    });

    it("skips a press that another call has used", () => {
        const first = listen(["g i"]);
        const stopFirst = stop;
        const second = listen(["g h", "x"]);
        for (const key of ["g", "h", "x", "g", "i"]) press(key);
        stopFirst();

        expect(first).toEqual(["g i"]);
        expect(second).toEqual(["x"]);
    });

    it("forgets a press after the longest delay", () => {
        const ran = listen(["g i"], { maximumDelay: 500 });
        press("g", { timeStamp: 10_000 });
        press("i", { timeStamp: 10_501 });
        expect(ran).toEqual([]);

        press("g", { timeStamp: 20_000 });
        press("i", { timeStamp: 20_500 });
        expect(ran).toEqual(["g i"]);
    });

    it("waits a second when no delay is given", () => {
        const ran = listen(["g i"]);
        press("g", { timeStamp: 10_000 });
        press("i", { timeStamp: 11_001 });
        expect(ran).toEqual([]);

        press("g", { timeStamp: 20_000 });
        press("i", { timeStamp: 21_000 });
        expect(ran).toEqual(["g i"]);
    });

    it.each([
        "<input>",
        '<input type="search">',
        "<textarea></textarea>",
        "<select></select>",
        '<div contenteditable="true"></div>',
    ])("leaves typing in %s alone", (html) => {
        const ran = listen([
            "?",
            "enter",
            "up",
            "shift+a",
            "mod+k",
            "escape",
            "f2",
        ]);
        const element = add(html);
        press("?", { shiftKey: true }, element);
        press("Enter", {}, element);
        press("ArrowUp", {}, element);
        press("A", { shiftKey: true }, element);
        expect(ran).toEqual([]);

        press("k", { ctrlKey: true }, element);
        press("Escape", {}, element);
        press("F2", {}, element);
        expect(ran).toEqual(["mod+k", "escape", "f2"]);
    });

    it("runs a shortcut with Command in a field on a Mac", () => {
        const ran = listen(["mod+k"], { isApple: true });
        press("k", { metaKey: true }, add("<input>"));

        expect(ran).toEqual(["mod+k"]);
    });

    it.each(["button", "color", "file", "image", "reset", "submit"])(
        'runs a sign on <input type="%s">, where nothing is typed',
        (type) => {
            const ran = listen(["?"]);
            press("?", { shiftKey: true }, add(`<input type="${type}">`));

            expect(ran).toEqual(["?"]);
        },
    );

    it("leaves a character that Option writes on a Mac to a field", () => {
        const names = ["alt+l", "alt+space", "alt+enter"];
        const field = add("<input>");
        const onMac = listen(names, { isApple: true });
        const event = press("@", { code: "KeyL", altKey: true }, field);
        press("\u00a0", { code: "Space", altKey: true }, field);
        press("Enter", { altKey: true }, field);
        expect(event.defaultPrevented).toBe(false);
        expect(onMac).toEqual(["alt+enter"]);

        press("@", { code: "KeyL", altKey: true });
        expect(onMac).toEqual(["alt+enter", "alt+l"]);

        stop();
        // This test page says AltGr for Alt, which no browser does.
        vi.spyOn(KeyboardEvent.prototype, "getModifierState").mockReturnValue(
            false,
        );
        const onWindows = listen(names);
        press("l", { code: "KeyL", altKey: true }, field);
        expect(onWindows).toEqual(["alt+l"]);
    });

    it("runs a sign that Option writes on a Mac, but not in a field", () => {
        const ran = listen(["[", "g ]"], { isApple: true });
        const field = add("<input>");
        const event = press("[", { code: "Digit5", altKey: true }, field);
        expect(event.defaultPrevented).toBe(false);
        expect(ran).toEqual([]);

        press("[", { code: "Digit5", altKey: true });
        press("g", { code: "KeyG" });
        press("Alt", { code: "AltLeft", altKey: true });
        press("]", { code: "Digit6", altKey: true });
        expect(ran).toEqual(["[", "g ]"]);
    });

    it.each(['<input type="range">', '<input type="radio">'])(
        "leaves the keys that move %s to it",
        (html) => {
            const ran = listen([
                "left",
                "home",
                "end",
                "pageup",
                "?",
                "mod+left",
            ]);
            const element = add(html);
            press("ArrowLeft", {}, element);
            press("Home", {}, element);
            press("End", {}, element);
            press("PageUp", {}, element);
            expect(ran).toEqual([]);

            press("?", { shiftKey: true }, element);
            press("ArrowLeft", { ctrlKey: true }, element);
            expect(ran).toEqual(["?", "mod+left"]);
        },
    );

    it.each(["<video controls></video>", "<audio controls></audio>"])(
        "leaves Space and the keys that seek to %s",
        (html) => {
            const ran = listen(["space", "left", "home", "enter", "mod+left"]);
            const element = add(html);
            press(" ", {}, element);
            press("ArrowLeft", {}, element);
            press("Home", {}, element);
            expect(ran).toEqual([]);

            press("Enter", {}, element);
            press("ArrowLeft", { ctrlKey: true }, element);
            expect(ran).toEqual(["enter", "mod+left"]);
        },
    );

    it("runs on a video that has no controls of its own", () => {
        const ran = listen(["space", "left"]);
        const element = add('<video tabindex="0"></video>');
        press(" ", {}, element);
        press("ArrowLeft", {}, element);

        expect(ran).toEqual(["space", "left"]);
    });

    it("leaves typing in a field of a web component alone", () => {
        const ran = listen(["a"]);
        const root = add("<div></div>").attachShadow({ mode: "open" });
        root.innerHTML = "<input>";
        press("a", {}, root.firstElementChild!);

        expect(ran).toEqual([]);
    });

    it.each([
        "<button></button>",
        "<summary></summary>",
        '<a href="/"></a>',
        '<svg><a href="/"></a></svg>',
        '<input type="checkbox">',
    ])("leaves Enter and Space to %s", (html) => {
        const ran = listen(["enter", "space", "a", "mod+enter"]);
        const container = add(html);
        const element = container.querySelector("a") ?? container;
        press("Enter", {}, element);
        press(" ", {}, element);
        expect(ran).toEqual([]);

        press("a", {}, element);
        press("Enter", { ctrlKey: true }, element);
        expect(ran).toEqual(["a", "mod+enter"]);
    });

    it("skips events that are handled, composing or without a key", () => {
        const ran = listen(["a"]);
        const element = add("<div></div>");
        element.addEventListener("keydown", (event) => event.preventDefault());
        press("a", {}, element);
        press("a", { isComposing: true });
        press("a", { keyCode: 229 });
        document.body.dispatchEvent(new Event("keydown", { bubbles: true }));

        expect(ran).toEqual([]);
    });

    it("keeps working after a shortcut throws", () => {
        let count = 0;
        stop = listenForShortcuts({
            shortcuts: {
                "g i": () => {
                    count += 1;
                    if (count === 1) throw new Error("no inbox");
                },
            },
        });
        for (const key of ["g", "i", "g", "i"]) {
            try {
                press(key);
            } catch {
                // This test page may pass the error on; a browser reports it.
            }
        }

        expect(count).toBe(2);
    });

    it.each([
        [["g", "g i"]],
        [["g i", "g"]],
        [["ctrl+k", "control+K"]],
        [["x", "g x y"]],
        [["g x y z", "x y"]],
    ])("refuses %j, where one can never run", (names) => {
        expect(() => listen(names)).toThrow(
            "one shortcut must not finish within another",
        );
    });

    it("takes a key that starts the name of another", () => {
        const ran = listen(["f", "f1", "mod+k", "ctrl+k"]);
        press("f");
        press("F1");
        press("k", { ctrlKey: true });

        expect(ran).toEqual(["f", "f1", "mod+k"]);
    });

    it.each([-1, Number.NaN])("refuses a longest delay of %d", (delay) => {
        expect(() => listen(["g i"], { maximumDelay: delay })).toThrow(
            new RangeError(
                `listenForShortcuts: maximumDelay must be 0 or more, received ${delay}`,
            ),
        );
    });

    it("takes a longest delay of 0 and one without an end", () => {
        const atOnce = listen(["g i"], { maximumDelay: 0 });
        press("g", { timeStamp: 10_000 });
        press("i", { timeStamp: 10_001 });
        expect(atOnce).toEqual([]);

        press("g", { timeStamp: 20_000 });
        press("i", { timeStamp: 20_000 });
        expect(atOnce).toEqual(["g i"]);

        stop();
        const always = listen(["g i"], { maximumDelay: Infinity });
        press("g", { timeStamp: 30_000 });
        press("i", { timeStamp: 90_000_000 });
        expect(always).toEqual(["g i"]);
    });

    it("refuses a name that is no shortcut", () => {
        expect(() => listen(["mod+entr"])).toThrow(RangeError);
    });
});

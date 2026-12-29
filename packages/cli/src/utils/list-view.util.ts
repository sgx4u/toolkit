import type { Key } from "node:readline";
import { getDisplayWidth, splitGraphemes } from "@sgx4u/string";
import type { PromptOptionType } from "../types/prompt.type.js";
import type { TerminalOutputType } from "../types/terminal.type.js";
import type {
    PromptActionType,
    PromptViewType,
} from "./prompt-session.util.js";
import type { PromptBodyType } from "./frame.util.js";
import type { SizeType } from "./screen.util.js";
import { cleanText, fitText, paint } from "./terminal.util.js";

/** The most options a list shows at once. */
const maximumPageSize = 10;

/** The list as it is filtered and scrolled. */
type ListStateType = {
    /** Each label as the filter compares it. */
    labels: string[];
    filter: string;
    search: string;
    /** The indexes of the options that match the filter, in option order. */
    matches: number[];
    /** The highlighted position in `matches`. */
    active: number;
    /** The first position of `matches` that shows. */
    top: number;
    pageSize: number;
    /** The indexes of the chosen options of a multiple choice. */
    chosen: Set<number>;
};

/** What a list view needs. */
type ListViewArgumentsType<Value> = {
    options: readonly PromptOptionType<Value>[];
    output: TerminalOutputType;
    /** The option highlighted at the start. */
    active: number;
    /** The options chosen at the start, for a multiple choice. */
    chosen?: readonly number[];
    isMultiple: boolean;
};

/**
 * Throws when `options` is empty.
 *
 * @throws `RangeError`
 */
export function assertOptions(
    functionName: string,
    options: readonly unknown[],
): void {
    if (options.length > 0) return;
    throw new RangeError(
        `${functionName}: options must be a list with at least one option, received 0 options`,
    );
}

/** The error for a default that no option holds. */
export function unknownDefaultError(
    functionName: string,
    argument: string,
    value: unknown,
): RangeError {
    const received =
        typeof value === "object" && value !== null
            ? "another object"
            : String(value);

    return new RangeError(
        `${functionName}: ${argument} must be one of the option values, received ${received}`,
    );
}

/**
 * A list that typing filters. A single choice gives the index of the
 * highlighted option, and a multiple choice the indexes of the chosen ones.
 */
export function createListView<Value>({
    options,
    output,
    active,
    chosen = [],
    isMultiple,
}: ListViewArgumentsType<Value>): PromptViewType<number[]> {
    const state: ListStateType = {
        labels: options.map(({ label }) => foldText(cleanText(label))),
        filter: "",
        search: "",
        matches: options.map((_, index) => index),
        active,
        top: 0,
        pageSize: maximumPageSize,
        chosen: new Set(chosen),
    };

    return {
        handleKey(text, key) {
            const isSpace = isMultiple && key.name === "space";
            const isFilterKey =
                key.name === "backspace" || (!isSpace && isTyped(text));
            // A paste types many keys, so the list is filtered only when read.
            if (!isFilterKey) applyFilter(state);

            if (key.name === "return" || key.name === "enter") {
                return submitList(state, options, isMultiple);
            }

            if (isSpace) return toggle(state);

            return moveInList(state, key) ?? filterList(state, text, key);
        },
        render(size) {
            applyFilter(state);

            return renderList(state, options, output, isMultiple, size);
        },
    };
}

/**
 * `text` as the filter compares it: without its case, and with a letter and
 * its accent as one character. The final sigma is made the other small sigma,
 * because which of the two `toLowerCase` gives depends on the letters around.
 */
function foldText(text: string): string {
    return text.toLowerCase().normalize("NFC").replaceAll("ς", "σ");
}

/** Whether a key typed this text, rather than a control character. */
function isTyped(text: string | undefined): text is string {
    return Boolean(text) && !/\p{Cc}/u.test(text!);
}

/**
 * Makes the matches those of the filter. A filter that only grew searches what
 * already matched. An accent typed after its letter changes that letter, so
 * then every option is searched.
 */
function applyFilter(state: ListStateType): void {
    const search = foldText(state.filter);
    if (search === state.search) return;
    if (!search.startsWith(state.search)) {
        state.matches = state.labels.map((_, index) => index);
    }

    state.search = search;
    state.matches = state.matches.filter((index) =>
        state.labels[index]!.includes(search),
    );
}

/** The answer of Enter, or nothing when no option is highlighted. */
function submitList<Value>(
    { matches, active, chosen }: ListStateType,
    options: readonly PromptOptionType<Value>[],
    isMultiple: boolean,
): PromptActionType<number[]> | undefined {
    const highlighted = matches[active];
    if (!isMultiple && highlighted === undefined) return undefined;

    const value = isMultiple
        ? [...chosen].sort((first, second) => first - second)
        : [highlighted!];
    const answer = value
        .map((index) => cleanText(options[index]!.label))
        .join(", ");

    return { type: "submit", value, answer };
}

/** Chooses the highlighted option, or takes the choice back. */
function toggle({
    matches,
    active,
    chosen,
}: ListStateType): PromptActionType<number[]> | undefined {
    const index = matches[active];
    if (index === undefined) return undefined;
    if (!chosen.delete(index)) chosen.add(index);

    return { type: "edit" };
}

/** Applies a key that moves the highlight. */
function moveInList(
    state: ListStateType,
    { name }: Key,
): PromptActionType<number[]> | undefined {
    const count = state.matches.length;
    const { active, pageSize } = state;
    const targets: Record<string, number> = {
        up: (active - 1 + count) % count,
        down: (active + 1) % count,
        home: 0,
        end: count - 1,
        pageup: Math.max(0, active - pageSize),
        pagedown: Math.min(count - 1, active + pageSize),
    };
    const target = name === undefined ? undefined : targets[name];
    if (target === undefined) return undefined;
    if (count > 0) state.active = target;

    return { type: "edit" };
}

/** Adds typed text to the filter or removes its last grapheme. */
function filterList(
    state: ListStateType,
    text: string | undefined,
    key: Key,
): PromptActionType<number[]> | undefined {
    if (key.name === "backspace") {
        if (state.filter === "") return undefined;
        const last = splitGraphemes(state.filter).at(-1)!;
        state.filter = state.filter.slice(0, -last.length);
    } else {
        if (!isTyped(text)) return undefined;
        state.filter += text;
    }

    state.active = 0;
    state.top = 0;

    return { type: "edit" };
}

/** The filter, the options that show and the count of the hidden ones. */
function renderList<Value>(
    state: ListStateType,
    options: readonly PromptOptionType<Value>[],
    output: TerminalOutputType,
    isMultiple: boolean,
    { width, maximumRows }: SizeType,
): PromptBodyType {
    const rows: string[] = [];
    if (state.filter !== "") {
        rows.push(fitText(`Filter: ${cleanText(state.filter)}`, width));
    }

    const { matches, active } = state;
    if (matches.length === 0) {
        const filterWidth = getDisplayWidth(rows[0] ?? "");
        rows.push(fitText("No matches", width));

        return { rows, cursorRow: 0, cursorColumn: filterWidth };
    }

    const room = maximumRows - rows.length;
    // When not every match fits, one row is for the count.
    state.pageSize = Math.max(
        1,
        Math.min(maximumPageSize, matches.length <= room ? room : room - 1),
    );
    state.top = Math.max(
        0,
        Math.min(state.top, active, matches.length - state.pageSize),
        active - state.pageSize + 1,
    );
    const cursorRow = rows.length + active - state.top;
    const shown = matches.slice(state.top, state.top + state.pageSize);
    for (const [offset, index] of shown.entries()) {
        const { label, hint } = options[index]!;
        const isActive = state.top + offset === active;
        const box = !isMultiple
            ? ""
            : state.chosen.has(index)
              ? "[x] "
              : "[ ] ";
        const note = hint ? ` (${cleanText(hint)})` : "";
        const row = fitText(
            `${isActive ? ">" : " "} ${box}${cleanText(label)}${note}`,
            width,
        );
        rows.push(isActive ? paint(output, "cyan", row) : row);
    }

    if (shown.length < matches.length) {
        rows.push(fitText(`${active + 1}/${matches.length}`, width));
    }

    return { rows, cursorRow, cursorColumn: 0 };
}

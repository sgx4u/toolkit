import type { Key } from "node:readline";
import { getDisplayWidth, splitGraphemes } from "@sgx4u/string";
import type {
    PromptActionType,
    PromptViewType,
} from "./prompt-session.util.js";
import { cleanText, fitText } from "./terminal.util.js";
import type { SizeType } from "./screen.util.js";
import type { PromptBodyType } from "./frame.util.js";

/** The most code units a typed answer may have, which `tooLongError` names. */
const maximumLength = 10_000;

const tooLongError =
    "The answer is too long: delete text, the limit is 10000 characters";

/** The text being edited, with the cursor as a code unit offset. */
type EditorStateType = {
    value: string;
    cursor: number;
    /** Whether typed text was left out because the answer is full. */
    isCut: boolean;
};

/**
 * A field of one line that is edited by graphemes. With `isHidden`, each
 * grapheme shows as `*`.
 */
export function createTextView({
    defaultValue,
    isHidden,
}: {
    defaultValue: string;
    isHidden: boolean;
}): PromptViewType<string> {
    const state: EditorStateType = { value: "", cursor: 0, isCut: false };

    return {
        handleKey(text, key) {
            if (key.name === "return" || key.name === "enter") {
                if (state.isCut) return undefined;
                const value = state.value || defaultValue;

                return {
                    type: "submit",
                    value,
                    answer: isHidden ? "********" : cleanText(value),
                };
            }

            return editText(state, text, key);
        },
        render: (size) => renderField(state, isHidden, size),
        isBlank: () => state.value === "",
    };
}

/** Applies a key that moves the cursor or changes the text. */
function editText(
    state: EditorStateType,
    text: string | undefined,
    key: Key,
): PromptActionType<string> | undefined {
    const { value, cursor } = state;
    switch (key.name) {
        case "left": {
            state.cursor -= previousLength(value, cursor);
            break;
        }
        case "right": {
            state.cursor += nextLength(value, cursor);
            break;
        }
        case "home": {
            state.cursor = 0;
            break;
        }
        case "end": {
            state.cursor = value.length;
            break;
        }
        case "backspace": {
            remove(state, cursor - previousLength(value, cursor), cursor);
            break;
        }
        case "delete": {
            remove(state, cursor, cursor + nextLength(value, cursor));
            break;
        }
        default: {
            if (key.ctrl && key.name === "u") {
                remove(state, 0, cursor);
                break;
            }

            return insert(state, key.name === "tab" && text ? " " : text);
        }
    }

    // The error of a full field stays until text is deleted.
    return state.isCut
        ? { type: "error", error: tooLongError }
        : { type: "edit" };
}

/**
 * The field on one row, scrolled so that the cursor shows: as much as fits
 * before the cursor, then as much as fits after it.
 */
function renderField(
    { value, cursor }: EditorStateType,
    isHidden: boolean,
    { width }: SizeType,
): PromptBodyType {
    const show = (grapheme: string): string =>
        isHidden ? "*" : cleanText(grapheme);
    const before = splitGraphemes(value.slice(0, cursor)).map(show);
    const after = splitGraphemes(value.slice(cursor)).map(show);
    const room = width - 2;

    let used = 0;
    let start = before.length;
    while (start > 0) {
        const next = used + getDisplayWidth(before[start - 1]!);
        if (next > room) break;
        used = next;
        start -= 1;
    }

    let total = used;
    let end = 0;
    while (end < after.length) {
        total += getDisplayWidth(after[end]!);
        if (total > room) break;
        end += 1;
    }

    const shown = before.slice(start).join("") + after.slice(0, end).join("");

    return {
        rows: [fitText(`> ${shown}`, width)],
        cursorRow: 0,
        cursorColumn: 2 + used,
    };
}

/** The code units of the grapheme before `cursor`. */
function previousLength(value: string, cursor: number): number {
    return splitGraphemes(value.slice(0, cursor)).at(-1)?.length ?? 0;
}

/** The code units of the grapheme after `cursor`. */
function nextLength(value: string, cursor: number): number {
    return splitGraphemes(value.slice(cursor))[0]?.length ?? 0;
}

/** Removes the text from `start` to `end` and puts the cursor at `start`. */
function remove(state: EditorStateType, start: number, end: number): void {
    if (start === end) return;
    state.value = state.value.slice(0, start) + state.value.slice(end);
    state.cursor = start;
    state.isCut = false;
}

/** Types `text` at the cursor, unless it is a control or the field is full. */
function insert(
    state: EditorStateType,
    text: string | undefined,
): PromptActionType<string> | undefined {
    if (!text || /\p{Cc}/u.test(text) || state.isCut) return undefined;
    const { value, cursor } = state;
    if (value.length + text.length > maximumLength) {
        state.isCut = true;

        return { type: "error", error: tooLongError };
    }

    state.value = value.slice(0, cursor) + text + value.slice(cursor);
    state.cursor += text.length;

    return { type: "edit" };
}

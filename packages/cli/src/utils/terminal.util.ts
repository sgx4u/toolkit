import { styleText } from "node:util";
import { stripAnsi, truncateToDisplayWidth } from "@sgx4u/string";
import type {
    PromptInputType,
    TerminalOutputType,
} from "../types/terminal.type.js";

const lineBreaksAndTabs = /\r\n|[\t\n\v\f\r\u0085\u2028\u2029]/gu;
const controlCharacters = /[\p{Cc}\p{Bidi_Control}]/gu;

/** The inputs that an open prompt reads. */
export const busyInputs: WeakSet<PromptInputType> = new WeakSet();

/** The outputs that an open prompt or a running spinner or bar draws on. */
export const busyOutputs: WeakSet<TerminalOutputType> = new WeakSet();

/**
 * Whether every stream is a terminal that can be redrawn and no CI service is
 * running the program.
 */
export function detectInteractive(
    streams: readonly { isTTY?: boolean }[],
): boolean {
    // Read while a caller's program runs, not while a task of this repository
    // does, so no task output depends on it.
    // eslint-disable-next-line turbo/no-undeclared-env-vars
    const { TERM, CI } = process.env;

    return (
        streams.every((stream) => stream.isTTY === true) &&
        TERM !== "dumb" &&
        (CI === undefined || CI === "" || CI === "0" || CI === "false")
    );
}

/**
 * Text that cannot move the cursor or reorder a row: no ANSI codes, line
 * breaks and tabs as spaces, and no other control or bidi characters.
 */
export function cleanText(text: string): string {
    return stripAnsi(text)
        .replace(lineBreaksAndTabs, " ")
        .replace(controlCharacters, "");
}

/** `text` cut with `...` to at most `width` columns. */
export function fitText(text: string, width: number): string {
    return truncateToDisplayWidth({
        text,
        maximumWidth: width,
        omission: "...",
    });
}

/**
 * `text` in one format, or as it is when `output` takes no colour. One format
 * a call, because Node 22.12 skips the stream and `NO_COLOR` for a list.
 */
export function paint(
    output: TerminalOutputType,
    format: "red" | "green" | "cyan",
    text: string,
): string {
    return styleText(format, text, { stream: output });
}

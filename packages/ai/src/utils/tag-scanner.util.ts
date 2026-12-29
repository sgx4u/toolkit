import { isTagName } from "./escape.util.js";

/** The longest opening tag, attributes included, that is read as a tag. */
const maxTagLength = 500;

/** What a tag may hold before its `>`; a quoted value may hold `<` and `>`. */
const tagBodyPattern = /^(?:=\s*"[^"]*"|=\s*'[^']*'|=(?!\s*["'])|[^<>=])*/;

/** A `/` that ends an unquoted value, so it does not close the tag itself. */
const unquotedSlashPattern = /=\s*[^\s"'=]*\/$/;

/** A tag opening or closing, or a piece of text with the tag it is inside. */
export type TagEventType =
    | { type: "open" | "close"; tag: string; raw: string }
    | { type: "text"; tag: string | undefined; text: string };

/** Reads tags out of text that arrives in pieces. */
export type TagScannerType = {
    /** The events of a further piece. A tag cut at its end is held back. */
    push: (chunk: string) => TagEventType[];
    /** The events of what is still held, as text. */
    end: () => TagEventType[];
};

/** Throws for a list that holds something other than tag names. */
export function assertTagNames(
    functionName: string,
    tags: readonly string[],
): void {
    for (const tag of tags) {
        if (!isTagName(tag)) {
            throw new RangeError(
                `${functionName}: tags must hold tag names, received ${JSON.stringify(tag)}`,
            );
        }
    }
}

/**
 * Creates a scanner for the named tags. Inside a tag only its own closing tag
 * is read, so what is inside stays text. `isIgnored` takes the position of a
 * `<` in all that was pushed and keeps it from starting a tag.
 */
export function createTagScanner(
    tags: readonly string[],
    isIgnored?: (position: number) => boolean,
): TagScannerType {
    let length = 0;
    let held = "";
    let current: string | undefined;

    const scan = (chunk: string, isEnd: boolean): TagEventType[] => {
        const text = held + chunk;
        const offset = length - held.length;
        length += chunk.length;
        held = "";
        const events: TagEventType[] = [];
        let from = 0;
        const emitText = (to: number): void => {
            if (to > from) {
                const piece = text.slice(from, to);
                events.push({ type: "text", tag: current, text: piece });
            }
        };
        let at = text.indexOf("<");
        while (at !== -1) {
            const names = current === undefined ? tags : [current];
            const match = isIgnored?.(offset + at)
                ? undefined
                : matchTag(text, at, names, current !== undefined);
            if (match === "partial" && !isEnd) {
                emitText(at);
                held = text.slice(at);
                return events;
            }
            if (match !== undefined && match !== "partial") {
                emitText(at);
                const type = current === undefined ? "open" : "close";
                const raw = text.slice(at, match.end);
                events.push({ type, tag: match.tag, raw });
                current = type === "open" ? match.tag : undefined;
                from = match.end;
            }

            at = text.indexOf("<", Math.max(at + 1, from));
        }

        emitText(text.length);

        return events;
    };

    return {
        push: (chunk) => scan(chunk, false),
        end: () => scan("", true),
    };
}

/**
 * The tag that starts at `at`, `"partial"` when the text ends before that is
 * known, or nothing.
 */
function matchTag(
    text: string,
    at: number,
    names: readonly string[],
    isClosing: boolean,
): { tag: string; end: number } | "partial" | undefined {
    let isPartial = false;
    for (const tag of names) {
        const start = isClosing ? `</${tag}` : `<${tag}`;
        const rest = text.slice(at, at + start.length);
        if (rest !== start) {
            isPartial ||= start.startsWith(rest);
            continue;
        }

        const next = at + start.length;
        if (next === text.length) return "partial";
        if (text[next] === ">") return { tag, end: next + 1 };
        if (!/\s/.test(text[next]!)) continue;

        const tail = text.slice(next, at + maxTagLength);
        const stop = tagBodyPattern.exec(tail)![0].length;
        // The text ends, or a quoted value is still open.
        if (stop === tail.length || tail[stop] === "=") {
            if (text.length < at + maxTagLength) return "partial";
        } else if (
            tail[stop] === ">" &&
            (!isClosing || tail.slice(0, stop).trim() === "") &&
            (tail[stop - 1] !== "/" ||
                unquotedSlashPattern.test(tail.slice(0, stop)))
        ) {
            return { tag, end: next + stop + 1 };
        }
    }

    return isPartial ? "partial" : undefined;
}

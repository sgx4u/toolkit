import type { JsonErrorType } from "../find-json-error/find-json-error.type.js";

/** The state of one strict check of JSON text, which may be fed piece by piece. */
export type JsonScanType = {
    /** One entry for each open object or array: whether it is an array. */
    stack: boolean[];
    expects:
        "value" | "item" | "key" | "member" | "colon" | "comma" | "nothing";
    token: "" | "string" | "number" | "literal";
    isKey: boolean;
    /** The escape being read, from its backslash. */
    escape: string;
    number: NumberStateType;
    literal: string;
    literalLength: number;
    /** The characters of the chunks before the current one. */
    offset: number;
    line: number;
    lineStart: number;
    error: JsonErrorType | undefined;
};

/**
 * Told where each value and key starts and ends, as indexes of the chunk. The
 * depth is the length of the stack. Returning `true` from `end` pauses.
 */
export type JsonScanHooksType = {
    start: (index: number, isKey: boolean, first: string) => void;
    end: (index: number, isKey: boolean) => boolean;
};

type NumberStateType =
    | "sign"
    | "zero"
    | "integer"
    | "point"
    | "fraction"
    | "mark"
    | "markSign"
    | "exponent";

/** Returns a check that starts at `start`, the length of a byte order mark. */
export function createJsonScan(start = 0): JsonScanType {
    return {
        stack: [],
        expects: "value",
        token: "",
        isKey: false,
        escape: "",
        number: "sign",
        literal: "",
        literalLength: 0,
        offset: 0,
        line: 1,
        lineStart: start,
        error: undefined,
    };
}

/**
 * Checks `chunk` from `from` and returns the index it stopped at: the end of the
 * chunk, a pause asked for by a hook, or the place of an error. Before the next
 * chunk, and before `finishScan`, the caller adds the length of this one to
 * `offset`.
 */
export function scanJson(
    scan: JsonScanType,
    chunk: string,
    from = 0,
    hooks?: JsonScanHooksType,
): number {
    let index = from;
    let isPaused = false;
    while (index < chunk.length && !isPaused && !scan.error) {
        if (scan.token === "string") {
            index = scanString(scan, chunk, index);
            if (!scan.token) isPaused = endValue(scan, index, hooks);
        } else if (scan.token === "number") {
            const next = readNumberState(scan.number, chunk.charAt(index));
            if (next) {
                scan.number = next;
                index += 1;
            } else if (isWholeNumber(scan.number)) {
                scan.token = "";
                isPaused = endValue(scan, index, hooks);
            } else {
                failScan(scan, "Bad number", index);
            }
        } else if (scan.token === "literal") {
            if (chunk[index] !== scan.literal[scan.literalLength]) {
                failScan(scan, `Expected '${scan.literal}'`, index);
                continue;
            }

            index += 1;
            scan.literalLength += 1;
            if (scan.literalLength === scan.literal.length) {
                scan.token = "";
                isPaused = endValue(scan, index, hooks);
            }
        } else {
            const character = chunk.charAt(index);
            if (character === "}" || character === "]") {
                if (closeContainer(scan, character, index)) {
                    index += 1;
                    isPaused = endValue(scan, index, hooks);
                }
            } else {
                readToken(scan, character, index, hooks);
                if (!scan.error) index += 1;
            }
        }
    }

    return index;
}

/** Ends the text, and records an error when the value is not complete. */
export function finishScan(scan: JsonScanType): void {
    if (scan.error) return;

    if (scan.token === "number" && isWholeNumber(scan.number)) {
        scan.token = "";
        endValue(scan, 0, undefined);
    }

    if (scan.token === "string") {
        failScan(scan, "Unterminated string", 0);
    } else if (scan.expects !== "nothing") {
        failScan(scan, `${describeExpected(scan)}, but the text ends`, 0);
    }
}

/** Reads inside a string, and clears the token after its closing quote. */
function scanString(scan: JsonScanType, chunk: string, from: number): number {
    let index = from;
    while (index < chunk.length) {
        const character = chunk.charAt(index);
        if (scan.escape) {
            scan.escape += character;
            const isShort = /^\\["\\/bfnrt]$/.test(scan.escape);
            if (isShort || /^\\u[\da-fA-F]{4}$/.test(scan.escape)) {
                scan.escape = "";
            } else if (!/^\\u[\da-fA-F]{0,3}$/.test(scan.escape)) {
                failScan(scan, "Bad escape in a string", index);
                return index;
            }
        } else if (character === '"') {
            scan.token = "";
            return index + 1;
        } else if (character === "\\") {
            scan.escape = character;
        } else if (character < " ") {
            failScan(scan, "Control character in a string", index);
            return index;
        } else {
            // Skips the plain part of the string in one step.
            const plain = /[ !#-[\]-\uFFFF]+/y;
            plain.lastIndex = index;
            plain.exec(chunk);
            index = plain.lastIndex;
            continue;
        }

        index += 1;
    }

    return index;
}

/** Reads one character that is outside every token and closes nothing. */
function readToken(
    scan: JsonScanType,
    character: string,
    index: number,
    hooks: JsonScanHooksType | undefined,
): void {
    if (character === " " || character === "\t" || character === "\r") return;

    if (character === "\n") {
        scan.line += 1;
        scan.lineStart = scan.offset + index + 1;
    } else if (character === ":" && scan.expects === "colon") {
        scan.expects = "value";
    } else if (character === "," && scan.expects === "comma") {
        scan.expects = scan.stack.at(-1) ? "value" : "key";
    } else if (scan.expects === "value" || scan.expects === "item") {
        startValue(scan, character, index, hooks);
    } else if (
        (scan.expects === "key" || scan.expects === "member") &&
        character === '"'
    ) {
        hooks?.start(index, true, character);
        scan.token = "string";
        scan.isKey = true;
    } else {
        failScan(scan, describeExpected(scan), index);
    }
}

/** Starts the value that `character` opens. */
function startValue(
    scan: JsonScanType,
    character: string,
    index: number,
    hooks: JsonScanHooksType | undefined,
): void {
    if (!/["{[\-\dtfn]/.test(character)) {
        failScan(scan, describeExpected(scan), index);
        return;
    }

    hooks?.start(index, false, character);
    if (character === "{" || character === "[") {
        scan.stack.push(character === "[");
        scan.expects = character === "[" ? "item" : "member";
    } else if (character === '"') {
        scan.token = "string";
    } else if (character === "t" || character === "f" || character === "n") {
        scan.token = "literal";
        scan.literal =
            character === "t" ? "true" : character === "f" ? "false" : "null";
        scan.literalLength = 1;
    } else {
        scan.token = "number";
        scan.number =
            character === "-" ? "sign" : character === "0" ? "zero" : "integer";
    }
}

/** Closes the open object or array, or records why `character` cannot. */
function closeContainer(
    scan: JsonScanType,
    character: string,
    index: number,
): boolean {
    const isArray = character === "]";
    const isOpen = scan.stack.at(-1) === isArray;
    const fits =
        scan.expects === "comma" ||
        scan.expects === (isArray ? "item" : "member");
    if (isOpen && fits) {
        scan.stack.pop();
        return true;
    }

    const isTrailing = isOpen && scan.expects === (isArray ? "value" : "key");
    failScan(
        scan,
        isTrailing ? "A trailing comma is not allowed" : describeExpected(scan),
        index,
    );

    return false;
}

/** Moves on after a value or a key, and tells the hooks. */
function endValue(
    scan: JsonScanType,
    index: number,
    hooks: JsonScanHooksType | undefined,
): boolean {
    const isKey = scan.isKey;
    scan.isKey = false;
    scan.expects = isKey
        ? "colon"
        : scan.stack.length > 0
          ? "comma"
          : "nothing";

    return hooks?.end(index, isKey) ?? false;
}

/** Says what the text should have held at this place. */
function describeExpected(scan: JsonScanType): string {
    switch (scan.expects) {
        case "key":
        case "member":
            return "Expected a property name in double quotes";
        case "colon":
            return "Expected ':'";
        case "comma":
            return `Expected ',' or '${scan.stack.at(-1) ? "]" : "}"}'`;
        case "nothing":
            return "Unexpected text after the value";
        default:
            return "Expected a value";
    }
}

/** Records the first error, at an index of the current chunk. */
function failScan(scan: JsonScanType, message: string, index: number): void {
    const offset = scan.offset + index;
    scan.error = {
        message,
        offset,
        line: scan.line,
        column: Math.max(1, offset - scan.lineStart + 1),
    };
}

/** Returns the state after one more character of a number, when it fits. */
function readNumberState(
    state: NumberStateType,
    character: string,
): NumberStateType | undefined {
    const isDigit = character >= "0" && character <= "9";
    if (isDigit) {
        if (state === "sign") return character === "0" ? "zero" : "integer";
        if (state === "zero") return undefined;
        if (state === "point") return "fraction";
        if (state === "mark" || state === "markSign") return "exponent";

        return state;
    }

    const isWhole = state === "zero" || state === "integer";
    if (character === ".") return isWhole ? "point" : undefined;

    if (character === "e" || character === "E") {
        return isWhole || state === "fraction" ? "mark" : undefined;
    }

    const isSign = character === "+" || character === "-";

    return isSign && state === "mark" ? "markSign" : undefined;
}

/** Reports whether a number may end in this state. */
function isWholeNumber(state: NumberStateType): boolean {
    return ["zero", "integer", "fraction", "exponent"].includes(state);
}

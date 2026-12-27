import {
    maximumBigIntDigits,
    maximumPatternLength,
    typedArrays,
    typedJsonKey,
} from "../constants/typed-json.constant.js";
import { parseJson } from "../parse-json/parse-json.js";

/** The numbers that JSON cannot hold, as they are written. */
const specialNumbers = new Set(["NaN", "Infinity", "-Infinity", "-0"]);

/**
 * Reads back the text that `serializeTypedJson` wrote.
 *
 * Text in any other form returns `undefined`, plain JSON included, and so does
 * a damaged table. A written `undefined` also reads as `undefined`, so wrap the
 * value in an object when the two must be told apart.
 *
 * It is safe to call on text from anywhere: no code runs, `__proto__` keys are
 * dropped, no class but the built-ins of the format is created, and a `BigInt`
 * over 10,000 digits or a `RegExp` source over 10,000 characters is refused. The
 * values themselves are still the sender's: check their types, and do not run a
 * `RegExp` from an untrusted sender, because some patterns take very long to
 * match.
 *
 * @example
 * parseTypedJson('{"typedJson":[{"at":1},["date",0]]}'); // { at: new Date(0) }
 * parseTypedJson('{"at": 0}'); // undefined
 * @see {@link serializeTypedJson}
 */
export function parseTypedJson(text: string): unknown {
    const table = readTable(text);
    if (table === undefined) return undefined;

    try {
        // Every value is made before any is filled, so a cycle can point back.
        const values = table.map(createValue);
        table.forEach((entry, index) => {
            fillValue(values[index], entry, values);
        });

        return values[0];
    } catch {
        return undefined;
    }
}

/** Returns the table of the text, when it has the form of one. */
function readTable(text: string): unknown[] | undefined {
    const parsed = parseJson(text);
    if (parsed === null || typeof parsed !== "object") return undefined;

    const table = (parsed as Record<string, unknown>)[typedJsonKey];

    return Object.keys(parsed).length === 1 && Array.isArray(table)
        ? table
        : undefined;
}

/** Makes the value of an entry; a container is made empty. */
function createValue(entry: unknown): unknown {
    if (entry === null || typeof entry !== "object") return entry;
    if (!Array.isArray(entry)) return {};

    const [type, first, second] = entry as unknown[];
    switch (type) {
        case "array":
            return [];
        case "map":
            return new Map();
        case "set":
            return new Set();
        case "undefined":
            return undefined;
        case "number":
            return readSpecialNumber(first);
        case "bigint":
            return readBigInt(first);
        case "date":
            return readDate(first);
        case "url":
            return new URL(readString(first));
        case "regexp":
            return createPattern(readString(first), readString(second));
        case "buffer":
            return createTypedArray("Uint8Array", readList(first)).buffer;
        case "typed":
            return createTypedArray(readString(first), readList(second));
        default:
            throw new TypeError("unknown type");
    }
}

/** Puts the values an entry names into its container. */
function fillValue(value: unknown, entry: unknown, values: unknown[]): void {
    if (entry === null || typeof entry !== "object") return;

    const read = (place: unknown): unknown => {
        const index = readNumber(place);
        if (!Number.isInteger(index) || index < 0 || index >= values.length) {
            throw new RangeError("no such value");
        }

        return values[index];
    };

    if (!Array.isArray(entry)) {
        // `parseJson` has dropped the `__proto__` keys.
        for (const [key, place] of Object.entries(entry)) {
            (value as Record<string, unknown>)[key] = read(place);
        }
    } else if (entry[0] === "array" || entry[0] === "set") {
        for (let index = 1; index < entry.length; index += 1) {
            const item = read(entry[index]);
            if (value instanceof Set) value.add(item);
            else (value as unknown[]).push(item);
        }
    } else if (entry[0] === "map") {
        for (let index = 1; index < entry.length; index += 2) {
            (value as Map<unknown, unknown>).set(
                read(entry[index]),
                read(entry[index + 1]),
            );
        }
    }
}

/** Reads a number that is written as text. */
function readSpecialNumber(value: unknown): number {
    const text = readString(value);
    if (!specialNumbers.has(text)) throw new TypeError("not a number");

    return Number(text);
}

/** Reads the digits of a `BigInt` of a bounded length. */
function readBigInt(value: unknown): bigint {
    const text = readString(value);
    const sign = text.startsWith("-") ? 1 : 0;
    if (text.length > maximumBigIntDigits + sign || !/^-?\d+$/.test(text)) {
        throw new TypeError("not a BigInt");
    }

    return BigInt(text);
}

/**
 * Reads the time of a `Date`, `null` for an invalid one. A time that the date
 * cannot hold as written, such as 1.5, is damage.
 */
function readDate(value: unknown): Date {
    if (value === null) return new Date(Number.NaN);

    const time = readNumber(value);
    const date = new Date(time);
    if (date.getTime() !== time) throw new RangeError("not a time");

    return date;
}

/** Returns `value` when it is a string. */
function readString(value: unknown): string {
    if (typeof value !== "string") throw new TypeError("not a string");

    return value;
}

/** Creates a `RegExp` with a source of a bounded length. */
function createPattern(source: string, flags: string): RegExp {
    if (source.length > maximumPatternLength) {
        throw new RangeError("pattern too long");
    }

    return new RegExp(source, flags);
}

/**
 * Creates the typed array an entry names. An item that the array cannot hold as
 * written, such as 300 in a `Uint8Array`, is damage.
 */
function createTypedArray(name: string, items: unknown[]): ArrayBufferView {
    if (!Object.hasOwn(typedArrays, name)) {
        throw new TypeError("unknown type");
    }

    const type = typedArrays[name]!;
    const read: (item: unknown) => number | bigint = name.startsWith("Big")
        ? readBigInt
        : readTypedNumber;
    const values = items.map((item) => read(item));
    const array = (type as Uint8ArrayConstructor).from(values as number[]);
    if (!values.every((value, index) => Object.is(value, array[index]))) {
        throw new RangeError("the array cannot hold the item");
    }

    return array;
}

/** Returns `value` when it is an array. */
function readList(value: unknown): unknown[] {
    if (!Array.isArray(value)) throw new TypeError("not a list");

    return value;
}

/** Returns `value` when it is a number. */
function readNumber(value: unknown): number {
    if (typeof value !== "number") throw new TypeError("not a number");

    return value;
}

/** Reads an item of a typed array of numbers. */
function readTypedNumber(value: unknown): number {
    return typeof value === "number" ? value : readSpecialNumber(value);
}

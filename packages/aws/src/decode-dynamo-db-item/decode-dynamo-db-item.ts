import { decodeBase64ToBytes } from "@sgx4u/string";
import { maximumDynamoDbNesting } from "../constants/aws.constant.js";
import { createArgumentError } from "../utils/argument.util.js";
import {
    assertPlainObject,
    isBytes,
    isPlainObject,
} from "../utils/object.util.js";
import type { DecodeDynamoDbItemArgumentsType } from "./decode-dynamo-db-item.type.js";

const functionName = "decodeDynamoDbItem";
/** A number as text: sign, whole digits, fraction digits and exponent. */
const numberPattern = /^([+-]?)(?=\.?\d)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/;

/** How the values of one attribute are read. */
type Reading = {
    /** The attribute, as an error names it. */
    name: string;
    numbers: "text" | undefined;
};

/**
 * Reads a DynamoDB item in typed JSON as a plain object.
 *
 * `S` becomes a string, `BOOL` a boolean, `NULL` `null`, `B` a `Uint8Array`,
 * `L` an array, `M` a plain object, and `SS`, `NS` and `BS` a `Set`. A key
 * such as `__proto__` stays an ordinary property. The order of list values is
 * kept, the item is not changed, and bytes that are already a `Uint8Array` are
 * not copied.
 *
 * A number becomes a `number`, and a whole number beyond
 * `Number.MAX_SAFE_INTEGER` a `bigint`, so one attribute can be either. A
 * number with a fraction that a `number` would change, such as
 * `0.1000000000000000000001`, is refused: read such an item with
 * `numbers: "text"`.
 *
 * @throws {RangeError} When the item is not a plain object; when a value is not
 * an object with one type such as `S` or `N` as its only key, holding what that
 * type holds; when bytes are not Base64; when a number is not written as one or
 * cannot be held without loss; or when there are more than 32 lists and maps
 * inside each other. The message names the top-level attribute, or `item`, and
 * never quotes a value.
 *
 * @example
 * decodeDynamoDbItem({ item: { id: { S: "p1" }, price: { N: "12" } } });
 * // { id: "p1", price: 12 }
 *
 * @example
 * decodeDynamoDbItem({ item: { id: { N: "9007199254740993" } } });
 * // { id: 9007199254740993n }
 * @see {@link encodeDynamoDbItem} Writes an item.
 */
export function decodeDynamoDbItem({
    item,
    numbers,
}: DecodeDynamoDbItemArgumentsType): Record<string, unknown> {
    assertPlainObject(functionName, "item", item);

    return decodeEntries(item, (key) => [{ name: `item.${key}`, numbers }, 0]);
}

/**
 * Decodes the entries of an item or a map. `place` gives how an entry is read,
 * and how many lists and maps are around its value.
 */
function decodeEntries(
    entries: Record<string, unknown>,
    place: (key: string) => [reading: Reading, depth: number],
): Record<string, unknown> {
    // `fromEntries` keeps a `__proto__` key as an ordinary property.
    return Object.fromEntries(
        Object.entries(entries).map(([key, value]) => [
            key,
            decodeValue(value, ...place(key)),
        ]),
    );
}

/** Decodes one value, which is an object with its type as the only key. */
function decodeValue(value: unknown, reading: Reading, depth: number): unknown {
    const entries = isPlainObject(value) ? Object.entries(value) : [];
    const [type, content] = (entries.length === 1 ? entries[0]! : []) as [
        string?,
        unknown?,
    ];

    switch (type) {
        case "S":
            return readText(content, reading);
        case "BOOL":
            if (typeof content !== "boolean") break;
            return content;
        case "NULL":
            if (typeof content !== "boolean") break;
            return null;
        case "N":
            return readNumber(content, reading);
        case "B":
            return readBytes(content, reading);
        case "SS":
            return readSet(content, reading, readText);
        case "NS":
            return readSet(content, reading, readNumber);
        case "BS":
            return readSet(content, reading, readBytes);
        case "L":
            if (!Array.isArray(content)) break;
            checkNesting(reading, depth);
            return content.map((element) =>
                decodeValue(element, reading, depth + 1),
            );
        case "M":
            if (!isPlainObject(content)) break;
            checkNesting(reading, depth);
            return decodeEntries(content, () => [reading, depth + 1]);
    }

    throw createShapeError(reading);
}

/** The error of a value that is not DynamoDB's typed JSON. */
function createShapeError({ name }: Reading): RangeError {
    return createArgumentError(
        functionName,
        name,
        'a DynamoDB value such as { S: "a" }',
        "something else",
    );
}

/** Gives a text content as it is. */
function readText(content: unknown, reading: Reading): string {
    if (typeof content === "string") return content;

    throw createShapeError(reading);
}

/** Reads the content of a set, which is a list, with `read` for each value. */
function readSet(
    content: unknown,
    reading: Reading,
    read: (element: unknown, reading: Reading) => unknown,
): Set<unknown> {
    if (!Array.isArray(content)) throw createShapeError(reading);

    return new Set(content.map((element) => read(element, reading)));
}

/**
 * Reads a number as a `number` when that keeps its value, and as a `bigint`
 * when it is whole and beyond the safe integers.
 */
function readNumber(
    content: unknown,
    reading: Reading,
): number | bigint | string {
    const text = readText(content, reading);
    const { name, numbers } = reading;
    if (numbers === "text") {
        if (numberPattern.test(text)) return text;
        throw createArgumentError(
            functionName,
            name,
            "a number written as text",
            "other text",
        );
    }

    const written = readDecimal(text);
    const value = Number(text);
    // The check also bounds the zeros that a `bigint` is written with.
    if (written && Number.isFinite(value)) {
        const { sign, digits, exponent } = written;
        if (exponent >= 0 && Math.abs(value) > Number.MAX_SAFE_INTEGER) {
            return BigInt(sign + digits + "0".repeat(exponent));
        }

        const held = readDecimal(String(value))!;
        if (
            held.sign === sign &&
            held.digits === digits &&
            held.exponent === exponent
        ) {
            return value;
        }
    }

    throw createArgumentError(
        functionName,
        name,
        'a number that JavaScript holds without loss, or be read with numbers: "text"',
        written ? "one with too many digits or out of range" : "other text",
    );
}

/**
 * Splits a number written as text into its sign, its digits without zeros at
 * either end and its power of ten, so that equal values split alike.
 */
function readDecimal(
    text: string,
): { sign: string; digits: string; exponent: number } | undefined {
    const match = numberPattern.exec(text);
    if (!match) return undefined;

    const [, sign, whole = "", fraction = "", exponent = "0"] = match;
    const all = whole + fraction;
    // Loops, because `/0+$/` takes quadratic time on a long run of zeros.
    let start = 0;
    while (all[start] === "0") start += 1;
    let end = all.length;
    while (end > start && all[end - 1] === "0") end -= 1;
    if (start === end) return { sign: "", digits: "0", exponent: 0 };

    return {
        sign: sign === "-" ? "-" : "",
        digits: all.slice(start, end),
        exponent: Number(exponent) - fraction.length + all.length - end,
    };
}

/** Gives bytes as they are, and decodes Base64 text. */
function readBytes(content: unknown, reading: Reading): Uint8Array {
    if (isBytes(content)) return content;
    if (typeof content !== "string") throw createShapeError(reading);
    const bytes = decodeBase64ToBytes(content);
    if (bytes) return bytes;

    throw createArgumentError(
        functionName,
        reading.name,
        "bytes or Base64 text",
        "other text",
    );
}

/** Refuses a list or map below the depth DynamoDB holds. */
function checkNesting({ name }: Reading, depth: number): void {
    if (depth < maximumDynamoDbNesting) return;

    throw createArgumentError(
        functionName,
        name,
        `at most ${maximumDynamoDbNesting} lists and maps inside each other`,
        "more",
    );
}

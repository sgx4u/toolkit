import { encodeBase64 } from "@sgx4u/string";
import { maximumDynamoDbNesting } from "../constants/aws.constant.js";
import type { DynamoDbValueType } from "../types/dynamo-db.type.js";
import { createArgumentError } from "../utils/argument.util.js";
import {
    assertPlainObject,
    describeKind,
    isBytes,
    isPlainObject,
} from "../utils/object.util.js";

const functionName = "encodeDynamoDbItem";

/**
 * Writes a plain object as a DynamoDB item in typed JSON, such as
 * `{ price: { N: "12" } }`, for `PutItem`, a key or expression values.
 *
 * Strings become `S`, numbers and `bigint`s `N`, booleans `BOOL`, `null`
 * `NULL`, a `Uint8Array` `B` in Base64, arrays `L`, plain objects `M`, and a
 * `Set` of strings, of numbers or of bytes `SS`, `NS` or `BS`. An attribute
 * or map entry that is `undefined` is left out. The order of list values and
 * set values is kept, and the item is not changed.
 *
 * A whole number between `-1e38` and `1e38` is written with every digit, so
 * `2 ** 60` is `"1152921504606846976"`. One beyond them is written as `String`
 * writes it, such as `"1e+38"`, because its exact digits can be more than the
 * 38 that DynamoDB keeps.
 *
 * The limits of DynamoDB on the size of an item, on the 38 digits and the
 * range of a number, on keys and on equal values in a set are not checked:
 * the service refuses those itself.
 *
 * @throws {RangeError} When the item is not a plain object, or holds a number
 * that is not finite, `undefined` in a list, a set that is empty or mixes
 * kinds, more than 32 lists and maps inside each other, or another value such
 * as a `Date`, a `Map`, a class instance or a function. The message names the
 * attribute and never quotes a text of the item.
 *
 * @example
 * encodeDynamoDbItem({ id: "p1", price: 12, tags: new Set(["a"]) });
 * // { id: { S: "p1" }, price: { N: "12" }, tags: { SS: ["a"] } }
 * @see {@link decodeDynamoDbItem} Reads an item back.
 * @see {@link signAwsRequest} Signs the request that carries the item.
 */
export function encodeDynamoDbItem(
    item: object,
): Record<string, DynamoDbValueType> {
    assertPlainObject(functionName, "item", item);

    return encodeEntries(item as Record<string, unknown>, (key) => [
        `item.${key}`,
        0,
    ]);
}

/**
 * Encodes the entries that are not `undefined`. `place` gives the name an
 * error uses for an entry, and how many lists and maps are around its value.
 */
function encodeEntries(
    entries: Record<string, unknown>,
    place: (key: string) => [name: string, depth: number],
): Record<string, DynamoDbValueType> {
    // `fromEntries` keeps a `__proto__` key as an ordinary property.
    return Object.fromEntries(
        Object.entries(entries)
            .filter(([, value]) => value !== undefined)
            .map(([key, value]) => [key, encodeValue(value, ...place(key))]),
    );
}

/** Encodes one value of the attribute `name`. */
function encodeValue(
    value: unknown,
    name: string,
    depth: number,
): DynamoDbValueType {
    if (typeof value === "string") return { S: value };
    if (typeof value === "boolean") return { BOOL: value };
    if (typeof value === "number" || typeof value === "bigint") {
        return { N: writeNumber(value, name) };
    }

    if (value === null) return { NULL: true };
    if (isBytes(value)) return { B: encodeBase64(value) };
    if (value instanceof Set) return encodeSet([...value], name);
    if (!Array.isArray(value) && !isPlainObject(value)) {
        throw createArgumentError(
            functionName,
            name,
            "a value DynamoDB can hold",
            describeKind(value),
        );
    }

    if (depth >= maximumDynamoDbNesting) {
        throw createArgumentError(
            functionName,
            name,
            `at most ${maximumDynamoDbNesting} lists and maps inside each other`,
            "more",
        );
    }

    if (Array.isArray(value)) {
        // `Array.from` visits the holes of a sparse array, which are refused.
        return {
            L: Array.from(value, (element) =>
                encodeValue(element, name, depth + 1),
            ),
        };
    }

    return { M: encodeEntries(value, () => [name, depth + 1]) };
}

/** Writes a number as DynamoDB reads it. */
function writeNumber(value: number | bigint, name: string): string {
    if (typeof value === "number" && !Number.isFinite(value)) {
        throw createArgumentError(
            functionName,
            name,
            "a finite number",
            String(value),
        );
    }

    // `String` rounds the digits of a whole number beyond the safe integers.
    return typeof value === "number" &&
        Number.isInteger(value) &&
        !Number.isSafeInteger(value) &&
        Math.abs(value) < 1e38
        ? String(BigInt(value))
        : String(value);
}

/** Encodes the values of a set, which must all be of one kind. */
function encodeSet(values: unknown[], name: string): DynamoDbValueType {
    if (values.length > 0) {
        if (values.every((value) => typeof value === "string")) {
            return { SS: values };
        }

        if (
            values.every(
                (value) =>
                    typeof value === "number" || typeof value === "bigint",
            )
        ) {
            return { NS: values.map((value) => writeNumber(value, name)) };
        }

        if (values.every(isBytes)) {
            return { BS: values.map((value) => encodeBase64(value)) };
        }
    }

    throw createArgumentError(
        functionName,
        name,
        "a set of only strings, only numbers or only bytes, and not empty",
        values.length === 0 ? "an empty set" : "other values",
    );
}

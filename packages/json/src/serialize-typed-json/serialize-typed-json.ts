import {
    maximumBigIntDigits,
    maximumPatternLength,
    typedArrays,
    typedJsonKey,
} from "../constants/typed-json.constant.js";

/** Gives the place of a value in the table, adding it when it is not there. */
type PlaceType = (value: unknown) => number;

/**
 * Writes a value as JSON text that keeps its types, for
 * `parseTypedJson` to read back.
 *
 * It keeps `undefined`, `NaN`, the infinities, `-0`, `BigInt`, `Date`,
 * `RegExp`, `URL`, `Map`, `Set`, `ArrayBuffer` and the typed arrays except
 * `Float16Array`, besides what JSON holds. An object that appears twice stays
 * one object, also in a cycle. `toJSON` is not called. Symbol keys, `__proto__`
 * keys and extra properties of an array or a built-in are left out, a hole in
 * an array comes back as `undefined`, an object without a prototype comes back
 * as a plain one, and each typed array gets a buffer of its own.
 *
 * A value that holds a function, a symbol or an instance of any other class,
 * such as an `Error` or a Node `Buffer`, returns `undefined` as a whole. So do
 * a `BigInt` of more than 10,000 digits, a `RegExp` source of more than 10,000
 * characters and a getter that throws.
 *
 * The text is a table of values, not the JSON of the value, so only
 * {@link parseTypedJson} reads it.
 *
 * @example
 * serializeTypedJson({ at: new Date(0) }); // '{"typedJson":[{"at":1},["date",0]]}'
 * serializeTypedJson(() => 1); // undefined
 * @see {@link parseTypedJson}
 * @see {@link stringifyJson}
 */
export function serializeTypedJson(value: unknown): string | undefined {
    const values: unknown[] = [];
    const places = new Map<unknown, number>();
    const place: PlaceType = (item) => {
        const known = places.get(item);
        if (known !== undefined) return known;

        if (item !== null && typeof item === "object") {
            places.set(item, values.length);
        }

        return values.push(item) - 1;
    };

    try {
        place(value);
        const table: unknown[] = [];
        // The list grows while it is read, so no nesting is too deep.
        for (let index = 0; index < values.length; index += 1) {
            table.push(writeEntry(values[index], place));
        }

        return JSON.stringify({ [typedJsonKey]: table });
    } catch {
        return undefined;
    }
}

/**
 * Writes one entry of the table: a JSON scalar, an object of places, or an
 * array whose first item names the type.
 */
function writeEntry(value: unknown, place: PlaceType): unknown {
    switch (typeof value) {
        case "string":
        case "boolean":
            return value;
        case "number":
            return isJsonNumber(value) ? value : ["number", writeNumber(value)];
        case "undefined":
            return ["undefined"];
        case "bigint":
            return ["bigint", writeBigInt(value)];
        case "object":
            return value === null ? null : writeObject(value, place);
        default:
            throw new TypeError("cannot be written");
    }
}

/** Reports whether JSON keeps a number as it is. */
function isJsonNumber(value: number | bigint): boolean {
    return Number.isFinite(value) && !Object.is(value, -0);
}

/** Writes a number that JSON cannot hold as text. */
function writeNumber(value: number | bigint): string {
    return Object.is(value, -0) ? "-0" : String(value);
}

/** Writes the digits of a `BigInt` that is not too long to read back. */
function writeBigInt(value: bigint): string {
    const text = value.toString();
    if (text.replace("-", "").length > maximumBigIntDigits) {
        throw new RangeError("too many digits");
    }

    return text;
}

/** Writes the entry of a plain object, an array or a kept built-in. */
function writeObject(value: object, place: PlaceType): unknown {
    const prototype: unknown = Object.getPrototypeOf(value);
    if (prototype === Object.prototype || prototype === null) {
        const entry: Record<string, number> = {};
        for (const [key, item] of Object.entries(value)) {
            if (key !== "__proto__") entry[key] = place(item);
        }

        return entry;
    }

    if (prototype === Array.prototype) {
        return writeList("array", value as unknown[], place);
    }

    if (prototype === Set.prototype) {
        return writeList("set", value as Set<unknown>, place);
    }

    if (prototype === Map.prototype) {
        const entry: unknown[] = ["map"];
        for (const [key, item] of value as Map<unknown, unknown>) {
            entry.push(place(key), place(item));
        }

        return entry;
    }

    return writeBuiltIn(value, prototype);
}

/** Writes the places of the items of an array or a set. */
function writeList(
    type: string,
    items: Iterable<unknown>,
    place: PlaceType,
): unknown[] {
    const entry: unknown[] = [type];
    for (const item of items) entry.push(place(item));

    return entry;
}

/** Writes the entry of a built-in that holds no other values. */
function writeBuiltIn(value: object, prototype: unknown): unknown[] {
    if (prototype === Date.prototype) {
        // JSON writes the `NaN` of an invalid date as `null`.
        return ["date", (value as Date).getTime()];
    }

    if (prototype === URL.prototype) return ["url", (value as URL).href];

    if (prototype === RegExp.prototype) {
        const { source, flags } = value as RegExp;
        if (source.length > maximumPatternLength) {
            throw new RangeError("pattern too long");
        }

        return ["regexp", source, flags];
    }

    if (prototype === ArrayBuffer.prototype) {
        const bytes = new Uint8Array(value as ArrayBuffer);

        return ["buffer", Array.from(bytes)];
    }

    for (const [name, type] of Object.entries(typedArrays)) {
        if (prototype !== type.prototype) continue;

        const items = Array.from(
            value as unknown as ArrayLike<number | bigint>,
            (item) => (isJsonNumber(item) ? item : writeNumber(item)),
        );

        return ["typed", name, items];
    }

    throw new TypeError("cannot be written");
}

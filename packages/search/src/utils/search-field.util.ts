import type {
    SearchFieldSourceType,
    SearchFieldValueType,
} from "../types/search-field.type.js";
import { removeInvisibleCharacters } from "./invisible-characters.util.js";
import { foldCase, foldLetterForms } from "./search-words.util.js";

/**
 * Writes the name of a field as it is compared: without case and invisible
 * characters, in one width and one encoding of an accent.
 *
 * @example
 * toFieldKey("Label") // "label"
 */
export function toFieldKey(name: string): string {
    return foldCase(foldLetterForms(removeInvisibleCharacters(name)));
}

/**
 * Lists the texts and numbers that one field of an item holds.
 *
 * @example
 * readFieldValues({ tags: ["a", 2] }, "tags") // ["a", 2]
 */
export function readFieldValues<Item>(
    item: Item,
    source: SearchFieldSourceType<Item>,
): (string | number)[] {
    return listFieldValues(
        typeof source === "function"
            ? source(item)
            : (item[source] as SearchFieldValueType),
    );
}

/**
 * Lists the texts that a field value holds.
 *
 * @example
 * listFieldTexts(["a", 2]) // ["a", "2"]
 * listFieldTexts(undefined) // []
 */
export function listFieldTexts(value: SearchFieldValueType): string[] {
    return listFieldValues(value).map(String);
}

/**
 * Lists the texts and numbers that a field value holds, leaving out anything
 * else.
 *
 * @example
 * listFieldValues(["a", 2]) // ["a", 2]
 * listFieldValues(null) // []
 */
function listFieldValues(value: SearchFieldValueType): (string | number)[] {
    const values: readonly unknown[] = Array.isArray(value) ? value : [value];

    return values.filter(
        (entry): entry is string | number =>
            typeof entry === "string" || typeof entry === "number",
    );
}

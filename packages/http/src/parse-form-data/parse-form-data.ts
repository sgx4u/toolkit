import { assertCount } from "../utils/assert-number.util.js";
import { addToNameTree, buildNameObject } from "../utils/name-tree.util.js";
import type { NameTreeType } from "../utils/name-tree.util.js";
import type {
    FormParsedType,
    ParseFormDataArgumentsType,
} from "./parse-form-data.type.js";

/**
 * Reads a `FormData` into an object, ready for a schema to check.
 *
 * Where `Object.fromEntries` keeps only the last value of a repeated name,
 * such as the ticked boxes of a group, this gives all of them as a list. Text
 * stays text. A file field that was left empty, which a browser sends as a
 * file with no name and no content, is left out. The names are read as
 * {@link parseQueryString} reads them: with `nested`, `a[b]` gives an object,
 * `a[]` a list, and keys `0`, `1` and so on a list. An entry named `__proto__`
 * is left out, and so is a nested key `__proto__`, `constructor` or
 * `prototype`. A form with more entries than `maximumKeys`, or a name deeper
 * than `maximumDepth`, gives `undefined`, and so does a name deeper than 1,000
 * keys whatever the limit.
 *
 * A name that appears once gives one value, so a group with one ticked box is
 * not a list unless its name ends in `[]` and is read with `"bracket"`.
 *
 * @throws {@link RangeError} When `maximumDepth` or `maximumKeys` is not a
 * positive integer or `Infinity`.
 * @example
 * parseFormData(createFormData({ values: { name: "Ada", tag: ["x", "y"] } })) // { name: "Ada", tag: ["x", "y"] }
 * @see {@link createFormData} Puts an object into a form.
 * @see {@link readMultipart} Reads a large upload part by part.
 */
export function parseFormData(
    input: FormData | ParseFormDataArgumentsType,
): FormParsedType | undefined {
    const {
        formData,
        arrayFormat = "repeat",
        nested,
        maximumDepth = 5,
        maximumKeys = 1000,
    }: ParseFormDataArgumentsType = input instanceof FormData
        ? { formData: input }
        : input;
    const functionName = "parseFormData";
    assertCount({
        functionName,
        name: "maximumDepth",
        value: maximumDepth,
        minimum: 1,
    });
    assertCount({
        functionName,
        name: "maximumKeys",
        value: maximumKeys,
        minimum: 1,
    });

    const tree: NameTreeType<string | File> = new Map();
    let count = 0;
    for (const [name, value] of formData) {
        count += 1;
        if (count > maximumKeys) return undefined;
        if (isEmptyFile(value)) continue;

        const isRead = addToNameTree({
            tree,
            name,
            values: [value],
            settings: { arrayFormat, nested, maximumDepth },
        });
        if (!isRead) return undefined;
    }

    return buildNameObject(tree);
}

/** Whether an entry is what a browser sends for a file field left empty. */
function isEmptyFile(value: string | File): boolean {
    return typeof value !== "string" && value.name === "" && value.size === 0;
}

import { safeString } from "../utils/text-value.util.js";
import type { InterpolateArgumentsType } from "./interpolate.type.js";

/** A placeholder of each pattern, with a key that may still have a stray dot. */
const placeholderExpressions = {
    curly: /\{(\w[\w.]*)\}/g,
    "double-curly": /\{\{ *(\w[\w.]*) *\}\}/g,
};

/**
 * Replaces `{name}` or `{{name}}` placeholders with string values.
 *
 * A key is one or more ASCII letters, digits or underscores, or several of
 * those joined by dots, such as `user.name` or `items.0`, which reads into
 * nested values. An own property with the whole key comes first. Only own
 * properties are read at every step. In `{{name}}` the key may have spaces
 * around it, as in `{{ name }}`. A missing key, or one whose value is
 * `undefined` or `null`, becomes an empty string, or stays as the placeholder
 * when `missing` is `"keep"`. Other values are written with `String`. Nothing
 * throws and the `values` object is not mutated.
 *
 * @example
 * interpolate({ template: "Hi {name}", values: { name: "Ada" } }) // "Hi Ada"
 * interpolate({ template: "Hi {user.name}", values: { user: { name: "Ada" } } }) // "Hi Ada"
 * interpolate({ template: "Hi {name}", values: {} }) // "Hi "
 * interpolate({ template: "Hi {name}", values: { name: null } }) // "Hi "
 * interpolate({ template: "Hi {name}", values: {}, missing: "keep" }) // "Hi {name}"
 * interpolate({ template: "Hi {{name}}", values: { name: "Ada" }, pattern: "double-curly" }) // "Hi Ada"
 * @see {@link formatSprintf} Formats a template with `%s` specifiers.
 */
export function interpolate({
    template,
    values,
    pattern = "curly",
    missing = "empty",
}: InterpolateArgumentsType): string {
    return template.replace(
        placeholderExpressions[pattern],
        (placeholder, key: string) => {
            // Checked here, as a repeated group in the expression would
            // overflow the stack on a key of millions of names.
            if (key.endsWith(".") || key.includes("..")) return placeholder;

            const found = readValue(values, key);
            if (found !== undefined && found !== null) return safeString(found);

            return missing === "keep" ? placeholder : "";
        },
    );
}

/**
 * The value of `key`, or of the dotted path it names, when every step is an
 * own property. `undefined` when there is none.
 */
function readValue(values: Record<string, unknown>, key: string): unknown {
    // A whole key with no value leaves the dotted path to answer.
    if (Object.hasOwn(values, key) && values[key] != null) return values[key];

    let value: unknown = values;
    for (const name of key.split(".")) {
        const isHolder =
            (typeof value === "object" && value !== null) ||
            typeof value === "function";
        if (!isHolder || !Object.hasOwn(value as object, name)) {
            return undefined;
        }

        value = (value as Record<string, unknown>)[name];
    }

    return value;
}

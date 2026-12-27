import { readTextArguments } from "../utils/arguments.util.js";
import { readYaml } from "../utils/yaml-reader.util.js";
import type {
    ParseYamlArgumentsType,
    ParseYamlResultType,
} from "./parse-yaml.type.js";

/**
 * Reads YAML text as YAML 1.2 reads it, or says why it does not.
 *
 * The rules of the core schema apply: `true`, `false`, `null`, `~` and
 * numbers have types, and `yes`, `no`, `on` and dates stay text. `__proto__`
 * is an ordinary own key. An alias gives a copy of its anchor, so no two
 * places of the result share a list or a map.
 *
 * A text it cannot read exactly is refused, not read in part: more than one
 * document, a tag outside the core schema, a key written with `?`, a key that
 * is a list or a map, an empty or `null` key, a number or boolean key that is
 * not in its plain form, such as `3.10` or `True`, a repeated key, a tab as
 * indentation, a whole number above `Number.MAX_SAFE_INTEGER` or below
 * `Number.MIN_SAFE_INTEGER`, nesting deeper than 500 levels and aliases that
 * expand to more than about a million values and characters. A text that is
 * not YAML is refused too, except that a line inside `[]` or `{}` that starts
 * with `]` or `}` may stand at the column of the key, or of the `- `, that
 * holds them. Nothing throws.
 *
 * The call takes the bare text or one arguments object.
 *
 * @example
 * parseYaml("on: [push]\nretries: 3");
 * // { success: true, value: { on: ["push"], retries: 3 } }
 * parseYaml("a: 1\na: 2");
 * // { success: false, reason: 'the key "a" is repeated', line: 2 }
 * parseYaml({
 *     text: "base: &b { image: app }\nweb: { <<: *b, port: 80 }",
 *     hasMergeKeys: true,
 * });
 * // { success: true, value: { base: { image: "app" }, web: { image: "app", port: 80 } } }
 * @see {@link parseYamlDocuments} Reads a text of several documents.
 * @see {@link formatYaml} Writes a value as YAML.
 */
export function parseYaml(
    input: string | ParseYamlArgumentsType,
): ParseYamlResultType {
    const { text, hasMergeKeys = false } =
        readTextArguments<ParseYamlArgumentsType>(input);
    const reading = readYaml({ text, hasMergeKeys, isSingle: true });
    if (!reading.success) return reading;

    return { success: true, value: reading.value[0] ?? null };
}

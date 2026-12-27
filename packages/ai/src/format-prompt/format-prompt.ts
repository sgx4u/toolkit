import { getTemplateVariables } from "../get-template-variables/get-template-variables.js";
import { placeholderPattern } from "../utils/placeholder.util.js";
import type { FormatPromptArgumentsType } from "./format-prompt.type.js";

/** A placeholder whose name has a letter outside ASCII, such as `{{prénom}}`. */
const foreignNamePattern =
    /\{\{ *(?=[A-Za-z0-9_.-]*(?![A-Za-z0-9])[\p{L}\p{M}\p{N}])([\p{L}\p{M}\p{N}_.-]+) *\}\}/u;

/**
 * Fills the `{{name}}` placeholders of a template, and throws when a value is
 * missing.
 *
 * A name is what {@link getTemplateVariables} lists, such as `user.name` or
 * `first-name`, and is the key of its value. A `{{…}}` that cannot be a name,
 * such as `{{first name}}`, stays in the prompt as written, except for the
 * letters outside ASCII below. A value that is absent, `undefined` or `null` is
 * an error. A filled value is never read as a template, so user text cannot add
 * placeholders. Values are written with `String`, and values the template does
 * not name are ignored. With a literal template TypeScript reports a missing or
 * misspelled name.
 *
 * @throws {@link RangeError} When a placeholder has no value.
 * @throws {@link RangeError} When the name of a placeholder has a letter outside
 * ASCII, such as `{{prénom}}`, which would stay in the prompt.
 * @example
 * formatPrompt({ template: "Hi {{name}}", values: { name: "Ada" } }) // "Hi Ada"
 * formatPrompt({ template: "{{a}}", values: { a: "{{b}}" } }) // "{{b}}"
 * @see {@link getTemplateVariables} Lists the names a template needs.
 */
export function formatPrompt<const Template extends string>({
    template,
    values,
}: FormatPromptArgumentsType<Template>): string {
    const foreign = foreignNamePattern.exec(template)?.[1];
    if (foreign !== undefined) {
        throw new RangeError(
            `formatPrompt: a placeholder name must be ASCII letters, digits, dots, hyphens and underscores, received ${foreign}`,
        );
    }

    const filled = values as Record<string, unknown>;
    for (const name of getTemplateVariables(template)) {
        const value = Object.hasOwn(filled, name) ? filled[name] : undefined;
        if (value === undefined || value === null) {
            throw new RangeError(
                `formatPrompt: values.${name} must be given, received ${value}`,
            );
        }
    }

    return template.replace(placeholderPattern, (_, name: string) =>
        String(filled[name]),
    );
}

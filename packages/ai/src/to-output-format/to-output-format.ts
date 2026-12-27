import { providerRules } from "../data/provider-rules.data.js";
import { toToolSchema } from "../to-tool-schema/to-tool-schema.js";
import type {
    OutputFormatByProviderType,
    OutputFormatProviderType,
    ToOutputFormatArgumentsType,
    ToOutputFormatResultType,
} from "./to-output-format.type.js";

/**
 * Builds the part of a request that makes a model answer with JSON of a given
 * schema, in the shape of the provider.
 *
 * The schema is converted as `toToolSchema` converts it. Where the result goes:
 *
 * - `openai`: the `text.format` of a Responses API request.
 * - `openai-chat`: the `response_format` of a Chat Completions request.
 * - `anthropic`: the `output_config.format` of a Messages request.
 * - `gemini`: spread into the `config` of `generateContent`, or into the
 *   `generationConfig` of the REST API.
 *
 * With OpenAI's strict rules an optional property comes back as `null`, which
 * `restoreToolArguments` takes out again. `strict: false` sends OpenAI the
 * schema as it is and gives no guarantee; the other two always hold the model
 * to it. Anthropic and Gemini have no place for `name` and `description`. A
 * name that OpenAI does not accept is kept and adds a warning. An array may be
 * the whole answer of Gemini, so it gets no warning about its root. `format` is
 * `undefined` when the schema could not be read. Nothing throws and no input
 * is mutated.
 *
 * Shapes checked against the documentation of each provider on 2026-12-23.
 *
 * @example
 * const schema = { type: "object", properties: { city: { type: "string" } }, required: ["city"], additionalProperties: false };
 * toOutputFormat({ name: "place", schema, provider: "anthropic" }).format
 * // { type: "json_schema", schema: { type: "object", properties: { city: { type: "string" } }, required: ["city"], additionalProperties: false } }
 * toOutputFormat({ name: "place", schema: { type: "object" }, provider: "openai", strict: false }).format
 * // { type: "json_schema", name: "place", schema: { type: "object" }, strict: false }
 * @see {@link toTool} Builds a tool definition.
 * @see {@link restoreToolArguments} Undoes the nulls of a strict reply.
 */
export function toOutputFormat<Provider extends OutputFormatProviderType>({
    name,
    description,
    schema,
    provider,
    strict = true,
}: ToOutputFormatArgumentsType<Provider>): ToOutputFormatResultType<Provider> {
    const isOpenAi = provider === "openai" || provider === "openai-chat";
    const { schema: converted, warnings } = toToolSchema({
        schema,
        // The MCP conversion is the unchanged copy with the root checked.
        provider: isOpenAi && !strict ? "mcp" : provider,
    });
    if (isOpenAi && !providerRules[provider].toolName.test(name)) {
        warnings.push({
            path: "",
            keyword: "name",
            action: "warned",
            message: "The provider does not accept this name.",
        });
    }
    if (converted === undefined) return { format: undefined, warnings };
    // The root warning is written for tool arguments, which are an object.
    const isArrayAnswer =
        providerRules[provider].arrayAnswers && converted["type"] === "array";

    const named = {
        name,
        ...(description === undefined ? {} : { description }),
        schema: converted,
        strict,
    };
    const formats: OutputFormatByProviderType = {
        openai: { type: "json_schema", ...named },
        "openai-chat": { type: "json_schema", json_schema: named },
        anthropic: { type: "json_schema", schema: converted },
        gemini: {
            responseMimeType: "application/json",
            responseJsonSchema: converted,
        },
    };

    return {
        format: formats[provider],
        warnings: isArrayAnswer
            ? warnings.filter(
                  (one) => one.path !== "" || one.keyword !== "type",
              )
            : warnings,
    };
}

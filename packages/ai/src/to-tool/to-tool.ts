import { providerRules } from "../data/provider-rules.data.js";
import { toToolSchema } from "../to-tool-schema/to-tool-schema.js";
import type { ToolSchemaProviderType } from "../types/tool-schema-provider.type.js";
import type {
    ToolDefinitionByProviderType,
    ToolInputSchemaType,
    ToToolArgumentsType,
    ToToolResultType,
} from "./to-tool.type.js";

/**
 * Builds the tool definition a provider takes around a converted schema.
 *
 * The schema is converted as `toToolSchema` converts it. `openai` gets a
 * Responses API function tool, `openai-chat` a Chat Completions one, with the
 * function under `function`, and `anthropic` a tool, all three strict unless
 * `strict` is `false`, which copies the schema as `mcp` gets it; `gemini` gets
 * a function declaration with `parametersJsonSchema`; `mcp` gets a tool with
 * `inputSchema`. A root without a `type`, `$ref`, `enum` or `const` is given
 * `"object"`, except in `parametersJsonSchema`. A name the provider does not
 * accept is kept and adds a warning. `tool` is `undefined` when the schema
 * could not be read. Nothing throws and no input is mutated.
 *
 * Anthropic limits strict tools across a whole request, which one call cannot
 * check. On Claude 5.5 and earlier: 20 strict tools, 24 optional parameters
 * and 16 parameters with a union type, over all strict tools and the JSON
 * output schema together. Later models take 256 strict tools. Both have
 * further limits on the size of the compiled schemas. Pass `strict: false`
 * for the tools that need no guarantee.
 *
 * @example
 * toTool({ name: "ping", schema: { type: "object" }, provider: "mcp" })
 * // { tool: { name: "ping", inputSchema: { type: "object" } }, warnings: [] }
 * toTool({ name: "get weather", schema: { type: "object" }, provider: "mcp" }).warnings[0]?.keyword
 * // "name"
 * @see {@link toToolSchema} Converts the schema alone.
 * @see {@link toToolChoice} Says whether the model may or must call a tool.
 */
export function toTool<Provider extends ToolSchemaProviderType>({
    name,
    description,
    schema,
    provider,
    strict = true,
}: ToToolArgumentsType<Provider>): ToToolResultType<Provider> {
    const isFree = !strict && provider !== "gemini" && provider !== "mcp";
    const { schema: converted, warnings } = toToolSchema({
        schema,
        // The MCP conversion is the unchanged copy with the root checked.
        provider: isFree ? "mcp" : provider,
    });
    if (!providerRules[provider].toolName.test(name)) {
        warnings.push({
            path: "",
            keyword: "name",
            action: "warned",
            message: "The provider does not accept this tool name.",
        });
    }
    if (converted === undefined) return { tool: undefined, warnings };
    // A root given `"object"` below has no root left to warn about.
    const isTypeGiven =
        provider !== "gemini" &&
        !["type", "$ref", "anyOf", "enum", "const"].some(
            (key) => key in converted,
        );

    const tool = buildTool(provider, name, description, converted, strict);

    // A type removed beside `anyOf` is given back to the root.
    const isTypeKept = "input_schema" in tool && tool.input_schema.type;

    return {
        tool: tool as ToolDefinitionByProviderType[Provider],
        warnings: warnings.filter(
            ({ path, keyword }) =>
                !(isTypeGiven && path === "" && keyword === "type") &&
                !(isTypeKept === "object" && path === "/type"),
        ),
    };
}

/** Places the name, description and schema where the provider reads them. */
function buildTool(
    provider: ToolSchemaProviderType,
    name: string,
    description: string | undefined,
    schema: Record<string, unknown>,
    strict: boolean,
): ToolDefinitionByProviderType[ToolSchemaProviderType] {
    const named = description === undefined ? { name } : { name, description };
    if (provider === "gemini") {
        return { ...named, parametersJsonSchema: schema };
    }

    const input = toInputSchema(schema);
    if (provider === "openai") {
        return { type: "function", ...named, parameters: input, strict };
    }
    if (provider === "openai-chat") {
        return {
            type: "function",
            function: { ...named, parameters: input, strict },
        };
    }
    if (provider === "anthropic") {
        return { ...named, input_schema: input, strict };
    }

    return { ...named, inputSchema: input };
}

/** Says the root is an object when it does not say what it is. */
function toInputSchema(schema: Record<string, unknown>): ToolInputSchemaType {
    const { type } = schema;
    const isObject =
        type === undefined
            ? !["$ref", "enum", "const"].some((key) => key in schema)
            : [type].flat().includes("object");

    return (
        isObject ? { ...schema, type: "object" } : schema
    ) as ToolInputSchemaType;
}

import type { ToolSchemaProviderType } from "../types/tool-schema-provider.type.js";

/** What one provider accepts in a tool schema. A field left out is no rule. */
export type ProviderRulesType = {
    /** Names the provider accepts for a tool. */
    toolName: RegExp;
    /** Keywords the provider reads. Left out, the schema is copied as it is. */
    keywords?: readonly string[];
    /** `format` values the provider reads. */
    formats?: readonly string[];
    /** `enum` and `const` hold only strings, numbers, booleans and null. */
    primitiveValuesOnly?: true;
    /** Every object sets `additionalProperties` to false. */
    closedObjects?: true;
    /** Every property is listed in `required`; an optional one accepts null. */
    requireEveryProperty?: true;
    /** `anyOf` cannot sit beside keywords such as `type` or `properties`. */
    anyOfStandsAlone?: true;
    /** `pattern` may not use backreferences, lookaround or `\b`. */
    plainPatterns?: true;
    /** The only `minItems` values accepted. */
    minItemsValues?: readonly number[];
    /** `const` is written as a one-value `enum`. */
    constAsEnum?: true;
    /** `definitions` is written as `$defs`. */
    definitionsAsDefs?: true;
    /** `$ref` cannot sit beside other keywords, so it goes into an `anyOf`. */
    refStandsAlone?: true;
    /** A recursive `$ref`: removed, or kept with a warning. */
    recursion?: "removed" | "warned";
    /** An array without `items` may be rejected. */
    requireItems?: true;
    /** A property or `items` without a `type` may be rejected. */
    requireTypes?: true;
    /** The root must be an object and may not be an `anyOf`. */
    objectRoot?: true;
    /** A whole answer may be an array. */
    arrayAnswers?: true;
    /** Most levels of nested schemas. */
    maximumDepth?: number;
    /** Most properties in one schema. */
    maximumProperties?: number;
    /** Most `enum` values in one schema. */
    maximumEnumValues?: number;
    /** Most properties that are not required. */
    maximumOptional?: number;
    /** Most properties with a union type. */
    maximumUnions?: number;
};

// The rules below were read from each provider's documentation on 2026-12-14.

// https://developers.openai.com/api/docs/guides/structured-outputs
// https://developers.openai.com/api/docs/guides/function-calling
// "Array schema missing items" is reported by users, not by the guide:
// https://community.openai.com/t/1357778
// So is "schema must have a 'type' key":
// https://community.openai.com/t/1147207
const openaiRules: ProviderRulesType = {
    toolName: /^[A-Za-z0-9_-]{1,64}$/,
    keywords: [
        "type",
        "enum",
        "const",
        "anyOf",
        "description",
        "title",
        "pattern",
        "format",
        "multipleOf",
        "maximum",
        "exclusiveMaximum",
        "minimum",
        "exclusiveMinimum",
        "minItems",
        "maxItems",
        "minLength",
        "maxLength",
        "properties",
        "required",
        "additionalProperties",
        "items",
        "$ref",
        "$defs",
        "patternProperties",
    ],
    formats: [
        "date-time",
        "time",
        "date",
        "duration",
        "email",
        "hostname",
        "ipv4",
        "ipv6",
        "uuid",
    ],
    primitiveValuesOnly: true,
    closedObjects: true,
    requireEveryProperty: true,
    definitionsAsDefs: true,
    refStandsAlone: true,
    requireItems: true,
    requireTypes: true,
    objectRoot: true,
    maximumDepth: 10,
    maximumProperties: 5000,
    maximumEnumValues: 1000,
};

export const providerRules: Readonly<
    Record<ToolSchemaProviderType, ProviderRulesType>
> = {
    openai: openaiRules,
    "openai-chat": openaiRules,
    // https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools
    // https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules
    // (read again on 2026-12-23)
    anthropic: {
        toolName: /^[A-Za-z0-9_-]{1,128}$/,
        keywords: [
            "type",
            "enum",
            "const",
            "anyOf",
            "allOf",
            "description",
            "title",
            "default",
            "pattern",
            "format",
            "minItems",
            "properties",
            "required",
            "additionalProperties",
            "items",
            "$ref",
            "$defs",
            "definitions",
        ],
        formats: [
            "date-time",
            "time",
            "date",
            "duration",
            "email",
            "hostname",
            "uri",
            "ipv4",
            "ipv6",
            "uuid",
        ],
        primitiveValuesOnly: true,
        closedObjects: true,
        anyOfStandsAlone: true,
        plainPatterns: true,
        minItemsValues: [0, 1],
        recursion: "removed",
        maximumOptional: 24,
        maximumUnions: 16,
    },
    // https://ai.google.dev/gemini-api/docs/structured-output
    // https://ai.google.dev/api/generate-content
    // An array as a whole answer, read on 2026-12-24:
    // https://aistudio.google.com/docs/structured-output
    // Google publishes no depth limit; 10 is where a warning is worth giving.
    gemini: {
        toolName: /^[A-Za-z_][A-Za-z0-9_.:-]{0,127}$/,
        keywords: [
            "type",
            "title",
            "description",
            "properties",
            "required",
            "additionalProperties",
            "enum",
            "format",
            "minimum",
            "maximum",
            "items",
            "prefixItems",
            "minItems",
            "maxItems",
            "anyOf",
            "$ref",
            "$defs",
            "propertyOrdering",
        ],
        constAsEnum: true,
        definitionsAsDefs: true,
        refStandsAlone: true,
        recursion: "warned",
        arrayAnswers: true,
        maximumDepth: 10,
    },
    // https://modelcontextprotocol.io/specification/2026-07-28/server/tools
    mcp: {
        toolName: /^[A-Za-z0-9_.-]{1,128}$/,
    },
};

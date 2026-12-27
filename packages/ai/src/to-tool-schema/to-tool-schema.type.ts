import type { ToolSchemaProviderType } from "../types/tool-schema-provider.type.js";
import type { ToolSchemaWarningType } from "../types/tool-schema-warning.type.js";

/** Arguments of `toToolSchema`. */
export type ToToolSchemaArgumentsType = {
    /**
     * A JSON Schema, or a Standard JSON Schema object such as a Zod schema.
     */
    schema: object;
    /** The provider whose rules are applied. */
    provider: ToolSchemaProviderType;
    /**
     * Which side of a Standard JSON Schema to read: the arguments a tool
     * takes, or the result it gives. A plain JSON Schema has one side only.
     *
     * @defaultValue "input"
     */
    io?: "input" | "output";
};

/** A converted schema and what the conversion changed. */
export type ToToolSchemaResultType = {
    /** The schema to send, or `undefined` when none could be read. */
    schema: Record<string, unknown> | undefined;
    /** Every change and every limit passed, in the order met. */
    warnings: ToolSchemaWarningType[];
};

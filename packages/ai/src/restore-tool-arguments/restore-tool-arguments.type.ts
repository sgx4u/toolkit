/** Arguments of `restoreToolArguments`. */
export type RestoreToolArgumentsArgumentsType = {
    /**
     * The schema the tool was built from, before `toTool` or `toToolSchema`
     * changed it: a JSON Schema, or a Standard JSON Schema object such as a
     * Zod schema.
     */
    schema: object;
    /** The parsed arguments of the model's tool call. */
    arguments: unknown;
};

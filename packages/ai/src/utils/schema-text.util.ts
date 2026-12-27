/** Writes the JSON text of a plain or Standard JSON Schema. */
export function readSchemaText(
    schema: object,
    io: "input" | "output",
): string | undefined {
    if (!isLibrarySchema(schema)) return writeJson(schema);

    const standard = schema["~standard"] as {
        jsonSchema: Record<
            "input" | "output",
            (options: { target: string }) => object
        >;
    };
    for (const target of ["draft-2020-12", "draft-07"]) {
        try {
            return writeJson(standard.jsonSchema[io]({ target }));
        } catch {
            // The next draft may be one the library can write.
        }
    }

    return undefined;
}

/**
 * Whether a schema is a library's, to be asked for its JSON Schema.
 *
 * `z.toJSONSchema()` returns a plain object with a hidden `~standard` of the
 * schema it came from. Its own keys are what the caller means.
 */
function isLibrarySchema(schema: object): schema is { "~standard": unknown } {
    return (
        "~standard" in schema &&
        (Object.getPrototypeOf(schema) !== Object.prototype ||
            Object.prototype.propertyIsEnumerable.call(schema, "~standard"))
    );
}

/** `JSON.stringify` that returns `undefined` for a cycle or a `BigInt`. */
function writeJson(value: object): string | undefined {
    try {
        return JSON.stringify(value);
    } catch {
        return undefined;
    }
}

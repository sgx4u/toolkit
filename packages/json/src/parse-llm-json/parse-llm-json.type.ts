/**
 * A Standard Schema v1 schema, which Zod, Valibot and ArkType schemas are.
 * Only the parts `parseLlmJson` reads are declared.
 */
export type StandardSchemaType<Output = unknown> = {
    /** The Standard Schema properties. */
    readonly "~standard": {
        /** The version of the standard. */
        readonly version: 1;
        /** The name of the schema library. */
        readonly vendor: string;
        /** Checks a value. */
        readonly validate: (
            value: unknown,
        ) =>
            | StandardSchemaResultType<Output>
            | Promise<StandardSchemaResultType<Output>>;
    };
};

/** What a Standard Schema `validate` returns. */
export type StandardSchemaResultType<Output> =
    | {
          /** The accepted value. */
          readonly value: Output;
          /** Absent for an accepted value. */
          readonly issues?: undefined;
      }
    | {
          /** Why the value was rejected. */
          readonly issues: readonly {
              /** What is wrong. */
              readonly message: string;
              /** Where it is wrong. */
              readonly path?:
                  | readonly (PropertyKey | { readonly key: PropertyKey })[]
                  | undefined;
          }[];
      };

/** The arguments of `parseLlmJson`. */
export type ParseLlmJsonArgumentsType<Output = unknown> = {
    /** What the model wrote. */
    text: string;
    /**
     * A Standard Schema that checks the value and types the result.
     *
     * @defaultValue no check
     */
    validate?: StandardSchemaType<Output>;
};

/** What `parseLlmJson` returns. */
export type ParseLlmJsonResultType<Output = unknown> =
    | {
          /** A value was read, and the schema accepted it. */
          success: true;
          /** The value, as the schema returned it. */
          value: Output;
          /** `false` when the text ended before the value was closed. */
          complete: boolean;
      }
    | {
          /** No value, or a rejected one. */
          success: false;
          /** What went wrong, in words that can go back to the model. */
          reason: string;
      };

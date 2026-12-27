/**
 * What a function that copies an object key by key returns. An array comes back as a plain object
 * keyed by index, and any other object as `Result`.
 */
export type KeyedCopyType<
    Source,
    Result,
    Value = Source extends readonly (infer Item)[] ? Item : never,
> = Source extends readonly unknown[] ? Record<string, Value> : Result;

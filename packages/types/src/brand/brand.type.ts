/**
 * A base type with a tag, so two values of the same base type cannot be mixed
 * up.
 *
 * A plain `string` cannot be assigned to a `Brand<string, "UserId">`, but the
 * branded value can be used as a `string`. Make one with a type assertion
 * after checking the value. Brands stack, so a union of tags means all of them,
 * not one. A base of `string | null` loses the `null`, so write
 * `Brand<string, "UserId"> | null`.
 *
 * The tag is the type of the key `__brand`, which no value holds when the code
 * runs. A string key makes brands from the ESM and the CommonJS declarations,
 * or from two installed versions, the same type. An editor offers the key, and
 * on a branded object the types that walk keys see it as a property.
 *
 * @example
 * type UserId = Brand<string, "UserId">;
 * const id = "u1" as UserId; // const other: UserId = "u1" is an error
 */
export type Brand<Base, Tag extends string> = Base & {
    readonly __brand: { readonly [Key in Tag]: true };
};

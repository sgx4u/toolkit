/**
 * A union of literals that still accepts any value of the base type, so an
 * editor keeps offering the literals.
 *
 * A plain `"sm" | string` collapses to `string`. The base type is `string`
 * unless a second argument says otherwise.
 *
 * @example
 * type Size = LiteralUnion<"sm" | "lg">;
 * const size: Size = "17px";
 */
export type LiteralUnion<
    Literals extends Base,
    Base extends string | number | bigint | boolean = string,
> = Literals | (Base & Record<never, never>);

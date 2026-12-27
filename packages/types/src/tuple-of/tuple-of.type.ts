/**
 * A tuple of a fixed length.
 *
 * A union of lengths gives a union of tuples. A length that is only known to
 * be a `number`, or that is over 500, gives an array. A negative or
 * fractional length gives `never`.
 *
 * @example
 * type Rgb = TupleOf<number, 3>;
 * // [number, number, number]
 *
 * @see {@link NonEmptyArray}
 * @see {@link Last}
 */
export type TupleOf<Item, Length extends number> = Length extends unknown
    ? number extends Length
        ? Item[]
        : // A number under 1e-6 is written with an exponent, such as `1e-7`.
          `${Length}` extends
                `-${string}` | `${string}.${string}` | `${string}e-${string}`
          ? never
          : BuildTupleType<Item, Length, []>
    : never;

/** Adds items until the tuple is long enough. */
type BuildTupleType<
    Item,
    Length extends number,
    Items extends Item[],
> = Items["length"] extends Length
    ? Items
    : Items["length"] extends 500
      ? Item[]
      : BuildTupleType<Item, Length, [...Items, Item]>;

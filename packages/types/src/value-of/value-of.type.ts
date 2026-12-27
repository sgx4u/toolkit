/**
 * The union of the value types of an object, or the item type of an array.
 *
 * An optional property adds `undefined`. A union gives the values of every
 * member. `any` gives `any`.
 *
 * @example
 * type Status = ValueOf<{ readonly open: "O"; readonly closed: "C" }>;
 * // "O" | "C"
 *
 * @see {@link Entries}
 */
export type ValueOf<Shape> = Shape extends readonly unknown[]
    ? Shape[number]
    : Shape[keyof Shape];

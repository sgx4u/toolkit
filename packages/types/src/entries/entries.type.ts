/**
 * The type of `Object.entries` for an object type: a list of `[key, value]`
 * pairs.
 *
 * Number keys are text, and symbol keys are left out. An optional property
 * adds `undefined` to its value. An array gives text indexes. A union is
 * changed member by member.
 *
 * The type trusts the object type. A value can hold more keys than its type
 * names, which is why `Object.entries` itself gives `string` keys. Use it only
 * for objects you build yourself.
 *
 * @example
 * type Rows = Entries<{ id: number; name: string }>;
 * // (["id", number] | ["name", string])[]
 *
 * @see {@link ValueOf}
 */
export type Entries<Shape> = Shape extends readonly unknown[]
    ? [`${number}`, Shape[number]][]
    : {
          [Key in keyof Shape]-?: Key extends string | number
              ? [`${Key}`, Shape[Key]]
              : never;
      }[keyof Shape][];

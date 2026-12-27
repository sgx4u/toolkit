/**
 * Reads a number from an item: the key of a property that holds a number, or a
 * function of the item, its index, and the source array.
 *
 * A key of a text, a `Date` or a property that can be `undefined` does not
 * compile. Code that has a type parameter for its items passes a function.
 */
export type NumberSelectorType<Item> =
    | NumberKeyType<Item>
    | ((item: Item, index: number, array: readonly Item[]) => number);

/**
 * The keys of an item that hold a number. A key such as `"1"` of a tuple is
 * also allowed as the number `1`.
 */
type NumberKeyType<Item> =
    KeysOfNumbersType<Item> | IndexOfKeyType<KeysOfNumbersType<Item>>;

/** The keys of an item whose property type is a number. */
type KeysOfNumbersType<Item, Key = keyof Item> = Key extends keyof Item
    ? Item[Key] extends number
        ? Key
        : never
    : never;

/** The number a key such as `"1"` stands for. */
type IndexOfKeyType<Key> = Key extends `${infer Index extends number}`
    ? Index
    : never;

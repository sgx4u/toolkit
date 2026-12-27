/** The value of an entry of an object: an item for an array, and not its methods or its `length`. */
export type KeyedValueType<Source> = Source extends readonly (infer Item)[]
    ? Item
    : Source[keyof Source];

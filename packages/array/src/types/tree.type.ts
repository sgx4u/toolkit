/** Where a node sits in its forest. Callbacks receive it after the node. */
export type TreeNodePositionType<Item> = {
    /** Number of ancestors. A root has depth `0`. */
    depth: number;
    /** The input node that holds this node, or `undefined` for a root. */
    parent: Item | undefined;
    /** Place among the siblings, counted from `0`. */
    index: number;
};

/**
 * `Item` without one property. Each member of a union keeps its own fields, and
 * so do the named fields beside an index signature.
 */
export type WithoutKeyType<Item, Key extends string> = Item extends unknown
    ? {
          [
              Property in keyof Item as Property extends Key ? never : Property
          ]: Item[Property];
      }
    : never;

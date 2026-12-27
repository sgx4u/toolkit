import type { WithoutKeyType } from "../types/tree.type.js";

/**
 * One node of the forest `buildTree` returns: the item's own fields, plus a
 * children array of the same node type. When the children key is not a literal
 * string, the type cannot name the property and is `Item` alone.
 */
export type BuildTreeNodeType<
    Item,
    ChildrenKey extends string = "children",
> = string extends ChildrenKey
    ? Item
    : WithoutKeyType<Item, ChildrenKey> & {
          [Key in ChildrenKey]: BuildTreeNodeType<Item, ChildrenKey>[];
      };

export type BuildTreeArgumentsType<
    Item,
    ChildrenKey extends string = "children",
> = {
    /** Flat items to nest. Each item becomes one node. */
    array: readonly Item[];
    /**
     * Property that holds an item's id when `getId` is omitted. Ids compare
     * with SameValueZero, and a number also matches its text.
     *
     * @defaultValue `"id"`
     */
    idKey?: string;
    /**
     * Property that holds an item's parent id when `getParentId` is omitted.
     * `null` and `undefined` mean the item has no parent.
     *
     * @defaultValue `"parentId"`
     */
    parentIdKey?: string;
    /**
     * Property that holds a node's children in the result.
     *
     * @defaultValue `"children"`
     */
    childrenKey?: ChildrenKey;
    /**
     * Reads the id of an item. When set, `idKey` is ignored.
     */
    getId?: (item: Item) => unknown;
    /**
     * Reads the parent id of an item. When set, `parentIdKey` is ignored. A
     * result of `null` or `undefined` means the item has no parent.
     */
    getParentId?: (item: Item) => unknown;
};

import type {
    TreeNodePositionType,
    WithoutKeyType,
} from "../types/tree.type.js";

/**
 * One node of the forest `mapTree` returns: what `mapper` returned, with the
 * new children under `Key` in place of any it had there. When `childrenKey`
 * is not a literal, the type cannot name the property and is `Result` alone.
 */
export type MapTreeNodeType<
    Result,
    Key extends string = "children",
> = string extends Key
    ? Result
    : WithoutKeyType<Result, Key> & {
          [Property in Key]: MapTreeNodeType<Result, Key>[];
      };

export type MapTreeArgumentsType<
    Item,
    Result extends object,
    Key extends string = string,
> = {
    /** Roots of the forest. The forest is not mutated. */
    array: readonly Item[];
    /**
     * Returns the node that replaces one input node. It is called with the
     * node and its position, which is enough for an indented label or an outline
     * number. The result writes children under `childrenKey`.
     */
    mapper: (node: Item, position: TreeNodePositionType<Item>) => Result;
    /**
     * Property that holds a node's children when `getChildren` is omitted. The
     * result writes children under this property.
     *
     * @defaultValue `"children"`
     */
    childrenKey?: Key;
    /**
     * Reads the children of a node. When set, `childrenKey` is ignored for
     * reading. A result that is not an array makes the node a leaf. When
     * `mapper` returns the property it reads, as a copy of the node does, set
     * `childrenKey` to that property: otherwise it keeps the old children. A
     * nested source such as `node.nested.list` keeps them either way.
     */
    getChildren?: (node: Item) => readonly Item[] | undefined;
};

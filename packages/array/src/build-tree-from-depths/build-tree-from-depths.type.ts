export type BuildTreeFromDepthsArgumentsType<
    Item,
    ChildrenKey extends string = "children",
> = {
    /** Flat items in display order. Each item becomes one node. */
    array: readonly Item[];
    /**
     * Property that holds an item's depth or level when `getDepth` is omitted.
     * Its value is a number or the text of a number, as a CSV column gives.
     * Any other value, such as a missing one, `null` or blank text, makes the
     * item a root, and the next item starts a root too.
     *
     * @defaultValue `"depth"`
     */
    depthKey?: string;
    /**
     * Reads the depth of an item. When set, `depthKey` is ignored. A result of
     * `NaN` makes the item a root, and the next item starts a root too.
     */
    getDepth?: (item: Item) => number;
    /**
     * Property that holds a node's children in the result.
     *
     * @defaultValue `"children"`
     */
    childrenKey?: ChildrenKey;
};

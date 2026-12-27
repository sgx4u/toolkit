/**
 * Makes the function that reads a node's children: `getChildren` when given,
 * or the property `childrenKey`.
 *
 * @example
 * createChildrenReader("items")({ items: [1] }) // [1]
 */
export function createChildrenReader<Item>(
    childrenKey: string,
    getChildren: ((node: Item) => unknown) | undefined,
): (node: Item) => unknown {
    return (
        getChildren ??
        ((node: Item): unknown =>
            (node as Record<string, unknown>)[childrenKey])
    );
}

/** What the left sidebar hides in a layer. */
export type LayerFilterType = {
    hiddenGroups: ReadonlySet<string>;

    /** Show only nodes whose note is missing or stale, and the nodes beside them. */
    onlyAttention: boolean;
};

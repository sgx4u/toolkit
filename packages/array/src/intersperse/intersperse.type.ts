export type IntersperseArgumentsType<Item, Separator> = {
    /** Items to place the separator between. */
    array: readonly Item[];
    /** Value placed between each pair of neighbouring items. */
    separator: Separator;
};

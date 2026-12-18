export type ChunkArgumentsType<Item> = {
    /** Items to split into consecutive groups. */
    array: readonly Item[];
    /** Most items in one group, a positive integer. The last group can be shorter. */
    size: number;
};

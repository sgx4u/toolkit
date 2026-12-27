/** An item and how well it matched. */
export type ScoredItemType<Item> = {
    /** The item. */
    item: Item;
    /** The score of the item. A higher score is a better match. */
    score: number;
};

/** An item that carries its own embedding. */
export type EmbeddedItemType = {
    /** The embedding of the item, from any model. Every item of one call has the same length as `queryEmbedding`. */
    embedding: ArrayLike<number>;
};

/** The arguments of `selectDiverseChunks`. */
export type SelectDiverseChunksArgumentsType<ItemType> = {
    /** The items to pick from, in any order. The same objects come back. */
    items: readonly ItemType[];
    /**
     * The embedding of the query, from the same model as the item embeddings.
     * Every item embedding has this length.
     */
    queryEmbedding: ArrayLike<number>;
    /**
     * The most items to pick. A non-negative integer. Fewer are picked when
     * `items` is shorter.
     */
    limit: number;
    /**
     * How much the score prefers relevance to the query over diversity from
     * the items already picked. A number from 0 to 1. `1` is relevance only.
     *
     * @defaultValue 0.5
     */
    relevanceWeight?: number;
    /**
     * Reads the embedding of one item. Leave it out when each item has an
     * `embedding` field.
     */
    getEmbedding?: (item: ItemType) => ArrayLike<number>;
};

/** A node's id, or the closest ids when the name is none. */
export type FoundNodeType =
    { id: string } | { id: undefined; closest: string[] };

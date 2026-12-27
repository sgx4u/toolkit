/** A place on the map, as the page's address holds it. */
export type PlaceType = {
    /** The id of the layer to show. */
    layer: string;

    /** The layer the visitor came from through a ghost node. */
    from?: string;

    /** The selected node. */
    node?: string;
};

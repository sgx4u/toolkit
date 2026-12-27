/** The cells around a geohash cell, of the same length. */
export type GeohashNeighborsType = {
    /** `undefined` for a cell at the north pole. */
    north: string | undefined;
    /** `undefined` for a cell at the north pole. */
    northEast: string | undefined;
    /** Cell to the east. */
    east: string;
    /** `undefined` for a cell at the south pole. */
    southEast: string | undefined;
    /** `undefined` for a cell at the south pole. */
    south: string | undefined;
    /** `undefined` for a cell at the south pole. */
    southWest: string | undefined;
    /** Cell to the west. */
    west: string;
    /** `undefined` for a cell at the north pole. */
    northWest: string | undefined;
};

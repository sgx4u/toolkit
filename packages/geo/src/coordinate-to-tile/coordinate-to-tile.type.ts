import type { CoordinateType } from "../types/geo.type.js";

/** Arguments of {@link coordinateToTile}. */
export type CoordinateToTileArgumentsType = {
    /** The place to find. */
    coordinate: CoordinateType;
    /** Zoom level, a whole number from 0 to 30. */
    zoom: number;
};

/** A square of a slippy map, as in the address `/{zoom}/{x}/{y}.png`. */
export type TileType = {
    /** Column, counted east from the antimeridian. */
    x: number;
    /** Row, counted south from the top of the map. */
    y: number;
    /** Zoom level. There are `2 ** zoom` columns and rows. */
    zoom: number;
};

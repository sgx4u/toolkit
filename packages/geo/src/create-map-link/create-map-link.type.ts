import type { CoordinateType } from "../types/geo.type.js";

/** Arguments of {@link createMapLink}. */
export type CreateMapLinkArgumentsType = {
    /** The map to open. */
    provider: "google" | "apple" | "openStreetMap";
    /** The place to show or to go to. */
    coordinate: CoordinateType;
    /** Name of the place. Only Apple Maps shows it, and only with `"show"`. */
    label?: string;
    /**
     * `"show"` marks the place; `"directions"` asks for the way there from
     * where the reader is.
     *
     * @defaultValue `"show"`
     */
    mode?: "show" | "directions";
};

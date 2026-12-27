import type { DatePartsInputType } from "../types/time.type.js";

export type GetWallTimeStatusArgumentsType = {
    /**
     * The wall-clock fields. Omitted fields default to their minimum.
     */
    parts: DatePartsInputType;
    /** An IANA name or a fixed offset. */
    timeZone: string;
};

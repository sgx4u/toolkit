import type { TimeZoneOptionsType } from "../types/options.type.js";

export type ParseIsoDateArgumentsType = TimeZoneOptionsType & {
    /** The candidate text. */
    value: string;
};

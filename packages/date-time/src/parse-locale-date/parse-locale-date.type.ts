import type {
    LocaleOptionsType,
    TimeZoneOptionsType,
} from "../types/options.type.js";

export type ParseLocaleDateArgumentsType = TimeZoneOptionsType &
    LocaleOptionsType & {
        /** The candidate text. */
        value: string;
    };

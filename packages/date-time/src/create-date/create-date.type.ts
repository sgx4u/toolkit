import type { DisambiguationType } from "../types/options.type.js";

export type CreateDateArgumentsType = {
    /** The proleptic Gregorian year. */
    year: number;
    /**
     * The month, from 1 through 12.
     *
     * @defaultValue `1`
     */
    month?: number | undefined;
    /**
     * The day of the month.
     *
     * @defaultValue `1`
     */
    day?: number | undefined;
    /**
     * The hour, from 0 through 23.
     *
     * @defaultValue `0`
     */
    hour?: number | undefined;
    /**
     * The minute, from 0 through 59.
     *
     * @defaultValue `0`
     */
    minute?: number | undefined;
    /**
     * The second, from 0 through 59.
     *
     * @defaultValue `0`
     */
    second?: number | undefined;
    /**
     * The millisecond, from 0 through 999.
     *
     * @defaultValue `0`
     */
    millisecond?: number | undefined;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset
     * (`+05:30`, `+0530`, or `+05`).
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
    /**
     * Which instant to use at a daylight-saving gap or overlap.
     *
     * @defaultValue `"compatible"`
     */
    disambiguation?: DisambiguationType;
};

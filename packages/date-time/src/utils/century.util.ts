import { toJulianDate } from "../to-julian-date/to-julian-date.js";

/** Centuries of 36,525 days from noon UTC on 1 January 2000, or `NaN` outside the range of `Date`. */
export function toCenturies(timestamp: number): number {
    return ((toJulianDate(timestamp) ?? Number.NaN) - 2_451_545) / 36_525;
}

import type { DateInputType } from "../types/date-input.type.js";
import type { PrincipalMoonPhaseType } from "../types/astronomy.type.js";

export type GetNextMoonPhaseArgumentsType = {
    /** The instant to search from, as a `Date`, a timestamp, or a date string. */
    date: DateInputType;
    /**
     * The phase to find.
     *
     * @defaultValue Whichever of the four comes first.
     */
    phase?: PrincipalMoonPhaseType;
};

/** One principal phase and when it happens. */
export type NextMoonPhaseType = {
    /** The instant of the phase. */
    date: Date;
    /** Which phase it is. */
    name: PrincipalMoonPhaseType;
};

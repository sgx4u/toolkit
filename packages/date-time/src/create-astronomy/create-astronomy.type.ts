import type { getMoonPhase } from "../get-moon-phase/get-moon-phase.js";
import type { getSunTimes } from "../get-sun-times/get-sun-times.js";
import type {
    BoundFunctionsType,
    DateTimeConfigType,
} from "../types/date-time-config.type.js";

/** Astronomy functions with one config's defaults already applied. */
export type AstronomyInstanceType<Config extends DateTimeConfigType> = {
    getMoonPhase: typeof getMoonPhase;
} & BoundFunctionsType<{ getSunTimes: typeof getSunTimes }, Config>;

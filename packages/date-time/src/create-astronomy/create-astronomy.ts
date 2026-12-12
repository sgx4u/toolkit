import { getMoonPhase } from "../get-moon-phase/get-moon-phase.js";
import { getSunTimes } from "../get-sun-times/get-sun-times.js";
import type { DateTimeConfigType } from "../types/date-time-config.type.js";
import {
    bindDateTimeConfig,
    freezeDateTimeConfig,
} from "../utils/config.util.js";
import type { AstronomyInstanceType } from "./create-astronomy.type.js";

/**
 * Builds astronomy functions with the same config as `createDateTime`.
 *
 * @param config - Defaults for every call. Omit it to keep the built-in defaults.
 * @throws {@link TypeError} When a config field has the wrong type.
 * @throws {@link RangeError} When a zone, locale, weekday, or other setting is unusable.
 * @example
 * const astronomy = createAstronomy({ timeZone: "UTC" });
 * astronomy.getSunTimes({
 *   date: "2024-03-20",
 *   location: { latitude: 0, longitude: 0 },
 * });
 */
export function createAstronomy<
    const Config extends DateTimeConfigType = DateTimeConfigType,
>(config?: Config): AstronomyInstanceType<Config> {
    const frozen = freezeDateTimeConfig({
        config,
        functionName: "createAstronomy",
    });
    return {
        getMoonPhase,
        ...bindDateTimeConfig({ config: frozen, functions: { getSunTimes } }),
    } as AstronomyInstanceType<Config>;
}

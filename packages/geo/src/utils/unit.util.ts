import type { DistanceUnitType } from "../types/geo.type.js";

/** How many meters one of each unit is. */
const metersPerUnit: Record<DistanceUnitType, number> = {
    meter: 1,
    kilometer: 1000,
    mile: 1609.344,
    "nautical-mile": 1852,
    foot: 0.3048,
    yard: 0.9144,
};

/** Writes a length given in `unit` as meters. */
export function toMeters(distance: number, unit: DistanceUnitType): number {
    return distance * metersPerUnit[unit];
}

/** Writes a length given in meters in `unit`. */
export function fromMeters(meters: number, unit: DistanceUnitType): number {
    return meters / metersPerUnit[unit];
}

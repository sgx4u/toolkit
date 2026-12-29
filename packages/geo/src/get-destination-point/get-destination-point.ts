import { earthRadius } from "../constants/earth.constants.js";
import { assertLength, readCoordinate } from "../utils/assert.util.js";
import { travel } from "../utils/sphere.util.js";
import { toMeters } from "../utils/unit.util.js";
import type { CoordinateType } from "../types/geo.type.js";
import type { GetDestinationPointArgumentsType } from "./get-destination-point.type.js";

/**
 * Gives the place reached by setting out on a bearing and following the great
 * circle for a distance.
 *
 * A distance of 0 gives the start. A distance longer than the way round the
 * earth keeps going round.
 *
 * @throws {RangeError} When the start is not a coordinate, `bearing` is not
 * finite or `distance` is not a finite number of 0 or more.
 * @example
 * getDestinationPoint({ from: { latitude: 0, longitude: 179.5 }, bearing: 90, distance: 100, unit: "kilometer" }) // { latitude: 5.506522912913065e-17, longitude: -179.6006796362755 }
 * @see {@link getBearing} Gives the bearing to a place.
 */
export function getDestinationPoint({
    from,
    bearing,
    distance,
    unit = "meter",
}: GetDestinationPointArgumentsType): CoordinateType {
    const functionName = "getDestinationPoint";
    const start = readCoordinate(from, { functionName, argument: "from" });
    if (!Number.isFinite(bearing)) {
        throw new RangeError(
            `${functionName}: bearing must be a finite number, received ${String(bearing)}`,
        );
    }

    assertLength(distance, { functionName, argument: "distance" });
    if (distance === 0) return start;

    return travel(start, {
        bearing,
        angle: toMeters(distance, unit) / earthRadius,
    });
}

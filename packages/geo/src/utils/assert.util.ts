import type { BoundingBoxType, CoordinateType } from "../types/geo.type.js";
import { wrapNumber } from "@sgx4u/number";

/** Where a checked value came from, for the error message. */
type ArgumentPlaceType = {
    /** Public function the caller called. */
    functionName: string;
    /** Name of the argument as the caller wrote it. */
    argument: string;
};

/**
 * Checks a coordinate and returns a copy with its longitude in -180 to 180.
 *
 * @throws {RangeError} When the latitude is not from -90 to 90 or a value is
 * not a finite number.
 */
export function readCoordinate(
    coordinate: CoordinateType,
    { functionName, argument }: ArgumentPlaceType,
): CoordinateType {
    const { latitude, longitude } = coordinate;
    if (!(Number.isFinite(latitude) && Math.abs(latitude) <= 90)) {
        throw new RangeError(
            `${functionName}: ${argument}.latitude must be from -90 to 90, received ${String(latitude)}`,
        );
    }
    if (!Number.isFinite(longitude)) {
        throw new RangeError(
            `${functionName}: ${argument}.longitude must be a finite number, received ${String(longitude)}`,
        );
    }

    return { latitude, longitude: wrapLongitude(longitude) };
}

/** Reads every coordinate of a list, naming the position of a bad one. */
export function readPath(
    path: readonly CoordinateType[],
    { functionName, argument }: ArgumentPlaceType,
): CoordinateType[] {
    return path.map((coordinate, index) =>
        readCoordinate(coordinate, {
            functionName,
            argument: `${argument}[${index}]`,
        }),
    );
}

/** Keeps a longitude from -180 to 180 and wraps any other into that range. */
export function wrapLongitude(longitude: number): number {
    if (longitude >= -180 && longitude <= 180) return longitude;

    return wrapNumber({ value: longitude, lower: -180, upper: 180 }) as number;
}

/**
 * Checks that a box has its latitudes in order and every side in range.
 *
 * @throws {RangeError} When a side is out of range or `south` is above
 * `north`.
 */
export function assertBoundingBox(
    box: BoundingBoxType,
    { functionName, argument }: ArgumentPlaceType,
): void {
    const { south, west, north, east } = box;
    if (!(south >= -90 && south <= north && north <= 90)) {
        throw new RangeError(
            `${functionName}: ${argument} must be a box with -90 <= south <= north <= 90, received south ${String(south)} and north ${String(north)}`,
        );
    }
    if (!(Math.abs(west) <= 180 && Math.abs(east) <= 180)) {
        throw new RangeError(
            `${functionName}: ${argument} must be a box with west and east from -180 to 180, received west ${String(west)} and east ${String(east)}`,
        );
    }
}

/**
 * Checks a length that cannot be negative, such as a radius.
 *
 * @throws {RangeError} When the value is negative or not finite.
 */
export function assertLength(
    value: number,
    { functionName, argument }: ArgumentPlaceType,
): void {
    if (!(Number.isFinite(value) && value >= 0)) {
        throw new RangeError(
            `${functionName}: ${argument} must be a finite number of 0 or more, received ${String(value)}`,
        );
    }
}

/**
 * Checks a whole number in a range, such as a zoom level.
 *
 * @throws {RangeError} When the value is not a whole number in the range.
 */
export function assertWholeNumber(
    value: number,
    {
        functionName,
        argument,
        lower,
        upper,
    }: ArgumentPlaceType & { lower: number; upper: number },
): void {
    if (!(Number.isInteger(value) && value >= lower && value <= upper)) {
        throw new RangeError(
            `${functionName}: ${argument} must be a whole number from ${lower} to ${upper}, received ${String(value)}`,
        );
    }
}

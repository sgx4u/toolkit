import type { CoordinateType } from "../types/geo.type.js";
import { toDegrees, toRadians } from "@sgx4u/number";

/**
 * Longitudes closer than this, in degrees, are one meridian: about 0.1 mm. It
 * takes up the rounding of a wrapped longitude.
 */
const meridianTolerance = 1e-9;

/** A point as a direction from the centre of the earth. */
export type VectorType = [x: number, y: number, z: number];

/** Writes degrees as radians. The caller has checked that they are finite. */
export function readRadians(degrees: number): number {
    return toRadians(degrees) as number;
}

/** Writes radians as degrees. The caller has checked that they are finite. */
export function readDegrees(radians: number): number {
    return toDegrees(radians) as number;
}

/** The angle between two points at the centre of the earth, by haversine. */
export function getAngle(from: CoordinateType, to: CoordinateType): number {
    const latitudeSine = Math.sin(readRadians(to.latitude - from.latitude) / 2);
    const longitudeSine = Math.sin(
        readRadians(to.longitude - from.longitude) / 2,
    );
    const haversine = Math.min(
        1,
        latitudeSine * latitudeSine +
            Math.cos(readRadians(from.latitude)) *
                Math.cos(readRadians(to.latitude)) *
                longitudeSine *
                longitudeSine,
    );

    return 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

/** A difference of longitudes as the shorter turn, from -180 to 180. */
export function getShortestTurn(difference: number): number {
    if (difference > 180) return difference - 360;

    return difference < -180 ? difference + 360 : difference;
}

/** The initial great-circle bearing in degrees, from 0 up to 360. */
export function getAzimuth(from: CoordinateType, to: CoordinateType): number {
    const fromLatitude = readRadians(from.latitude);
    const toLatitude = readRadians(to.latitude);
    // One meridian may be written as 180 and as -180, a whole turn apart.
    const turn = getShortestTurn(to.longitude - from.longitude);
    const difference =
        Math.abs(turn) < meridianTolerance ? 0 : readRadians(turn);
    const east = Math.sin(difference) * Math.cos(toLatitude);
    const north =
        Math.cos(fromLatitude) * Math.sin(toLatitude) -
        Math.sin(fromLatitude) * Math.cos(toLatitude) * Math.cos(difference);
    const degrees = readDegrees(Math.atan2(east, north));

    return degrees < 0 ? (degrees + 360) % 360 : degrees;
}

/**
 * The point reached from `from` on a bearing in degrees after an angle at the
 * centre of the earth. It works with vectors, so it is right at the poles.
 */
export function travel(
    from: CoordinateType,
    { bearing, angle }: { bearing: number; angle: number },
): CoordinateType {
    const latitude = readRadians(from.latitude);
    const longitude = readRadians(from.longitude);
    const direction = readRadians(bearing);
    const northward = Math.cos(direction) * Math.sin(angle);
    const eastward = Math.sin(direction) * Math.sin(angle);
    const outward =
        Math.cos(latitude) * Math.cos(angle) - Math.sin(latitude) * northward;

    return toCoordinate([
        outward * Math.cos(longitude) - eastward * Math.sin(longitude),
        outward * Math.sin(longitude) + eastward * Math.cos(longitude),
        Math.sin(latitude) * Math.cos(angle) + Math.cos(latitude) * northward,
    ]);
}

/** Writes a coordinate as a unit vector. */
export function toVector({ latitude, longitude }: CoordinateType): VectorType {
    const cosine = Math.cos(readRadians(latitude));

    return [
        cosine * Math.cos(readRadians(longitude)),
        cosine * Math.sin(readRadians(longitude)),
        Math.sin(readRadians(latitude)),
    ];
}

/** Writes a vector of any length as the coordinate it points at. */
export function toCoordinate([x, y, z]: VectorType): CoordinateType {
    return {
        latitude: readDegrees(Math.atan2(z, Math.hypot(x, y))),
        longitude: readDegrees(Math.atan2(y, x)),
    };
}

/** The mean direction of some points, or `undefined` when they cancel out. */
export function getMeanCoordinate(
    coordinates: readonly CoordinateType[],
): CoordinateType | undefined {
    const sum: VectorType = [0, 0, 0];
    for (const coordinate of coordinates) {
        const [x, y, z] = toVector(coordinate);
        sum[0] += x;
        sum[1] += y;
        sum[2] += z;
    }

    if (Math.hypot(...sum) <= coordinates.length * 1e-12) return undefined;

    return toCoordinate(sum);
}

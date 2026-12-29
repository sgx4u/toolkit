import { wgs84Flattening, wgs84Radius } from "../constants/earth.constants.js";
import type { CoordinateType } from "../types/geo.type.js";
import { readRadians } from "./sphere.util.js";

/** Polar radius of the ellipsoid in meters. */
const polarRadius = /* @__PURE__ */ (() =>
    wgs84Radius * (1 - wgs84Flattening))();

/** Second eccentricity squared. */
const secondEccentricity = /* @__PURE__ */ (() =>
    (wgs84Radius * wgs84Radius - polarRadius * polarRadius) /
    (polarRadius * polarRadius))();

/**
 * Latitudes closer to the equator than this, in degrees, are read as on it:
 * about 0.1 micrometers. It keeps the search within what doubles can tell apart.
 */
const equatorWidth = 1e-12;

/** Nodes and weights of 10-point Gauss-Legendre quadrature, one half. */
const quadrature: [node: number, weight: number][] = [
    [0.148874338981631, 0.295524224714753],
    [0.433395394129247, 0.269266719309996],
    [0.679409568299024, 0.219086362515982],
    [0.865063366688985, 0.149451349150581],
    [0.973906528517172, 0.066671344308688],
];

/** The two latitudes on the auxiliary sphere, as sines and cosines. */
type EndsType = {
    firstSine: number;
    firstCosine: number;
    secondSine: number;
    secondCosine: number;
};

/** What a geodesic leaving the first point on one heading comes to. */
type ShotType = {
    /** Longitude it has covered when it reaches the second latitude. */
    longitude: number;
    /** Its length in meters. */
    length: number;
};

/**
 * The length of the shortest path between two points on the WGS 84 ellipsoid,
 * in meters.
 *
 * It follows Karney's method (2013): the points are turned so that the
 * longitude a geodesic covers grows with its starting azimuth, and the azimuth
 * is found by root finding inside a bracket. It is searched as the angle from
 * due east, because near the equator it is very close to east, where doubles
 * are fine enough only for that angle, so it also ends for opposite
 * points. The two integrals are computed by quadrature.
 */
export function getGeodesicLength(
    from: CoordinateType,
    to: CoordinateType,
): number {
    const isFromOuter = Math.abs(from.latitude) >= Math.abs(to.latitude);
    const first = isFromOuter ? from : to;
    const second = isFromOuter ? to : from;
    const firstLatitude = readLatitude(first.latitude);
    const sign = firstLatitude > 0 ? -1 : 1;
    const difference = Math.abs(to.longitude - from.longitude);
    // Every longitude is the same place at a pole.
    const target =
        Math.abs(firstLatitude) === 90
            ? 0
            : readRadians(difference > 180 ? 360 - difference : difference);
    const onEquator = firstLatitude === 0;
    if (onEquator && target <= (1 - wgs84Flattening) * Math.PI) {
        return wgs84Radius * target;
    }

    const [firstSine, firstCosine] = getReduced(sign * firstLatitude);
    const [secondSine, secondCosine] = getReduced(
        sign * readLatitude(second.latitude),
    );
    const ends = {
        // A hair south of the equator, so the geodesic leaves southwards.
        firstSine: onEquator ? -1e-150 : firstSine,
        firstCosine,
        secondSine,
        secondCosine,
    };
    // Along one meridian.
    if (target === 0) return shoot(ends, -Math.PI / 2).length;

    return shoot(ends, findHeading(ends, target)).length;
}

/** A latitude in degrees, with one next to the equator put on it. */
function readLatitude(latitude: number): number {
    return Math.abs(latitude) < equatorWidth ? 0 : latitude;
}

/** Sine and cosine of the reduced latitude of a latitude in degrees. */
function getReduced(latitude: number): [sine: number, cosine: number] {
    const radians = readRadians(latitude);
    const sine = (1 - wgs84Flattening) * Math.sin(radians);
    const cosine = Math.cos(radians);
    const length = Math.hypot(sine, cosine);

    return [sine / length, cosine / length];
}

/** Follows the geodesic that leaves the first point on `heading`. */
function shoot(ends: EndsType, heading: number): ShotType {
    const { firstSine, firstCosine, secondSine, secondCosine } = ends;
    // Sine and cosine of the azimuth, which is `heading` past due east.
    const sine = Math.cos(heading);
    const cosine = -Math.sin(heading);
    const equatorSine = sine * firstCosine;
    const equatorCosine = Math.hypot(cosine, sine * firstSine);
    const north = cosine * firstCosine;
    // Taken from the sines near the equator, where the cosines all round to 1.
    const gap =
        firstCosine < -firstSine
            ? (secondCosine - firstCosine) * (secondCosine + firstCosine)
            : (firstSine - secondSine) * (firstSine + secondSine);
    const secondNorth = Math.sqrt(Math.max(0, north * north + gap));
    const start = Math.atan2(firstSine, north);
    const arc = getTurn([firstSine, north], [secondSine, secondNorth]);
    const sphereLongitude = getTurn(
        [equatorSine * firstSine, north],
        [equatorSine * secondSine, secondNorth],
    );
    const factor = secondEccentricity * equatorCosine * equatorCosine;
    let distance = 0;
    let correction = 0;
    for (const [node, weight] of quadrature) {
        for (const side of [-node, node]) {
            const position = Math.sin(start + (arc * (1 + side)) / 2);
            const root = Math.sqrt(1 + factor * position * position);
            distance += weight * root;
            correction +=
                (weight * (2 - wgs84Flattening)) /
                (1 + (1 - wgs84Flattening) * root);
        }
    }

    return {
        longitude:
            sphereLongitude -
            (wgs84Flattening * equatorSine * correction * arc) / 2,
        length: (polarRadius * distance * arc) / 2,
    };
}

/**
 * The starting heading, in radians south of due east, whose geodesic covers
 * `target` radians of longitude, by regula falsi with a bisection step every
 * third turn. When one side of the bracket moves twice in a row, the error kept
 * for the other is halved, so that it moves too.
 */
function findHeading(ends: EndsType, target: number): number {
    let low = -Math.PI / 2;
    let high = Math.PI / 2;
    let lowError = -target;
    let highError = Math.PI - target;
    let heading = 0;
    let wasShort: boolean | undefined;
    for (let turn = 0; turn < 200; turn += 1) {
        const guess = low - (lowError * (high - low)) / (highError - lowError);
        heading =
            turn % 3 !== 2 && guess > low && guess < high
                ? guess
                : (low + high) / 2;
        const error = shoot(ends, heading).longitude - target;
        if (Math.abs(error) < 1e-14) break;
        const isShort = error < 0;
        if (isShort) {
            low = heading;
            lowError = error;
            if (wasShort === true) highError /= 2;
        } else {
            high = heading;
            highError = error;
            if (wasShort === false) lowError /= 2;
        }

        wasShort = isShort;
    }

    return heading;
}

/** The angle from 0 to π that turns the first direction into the second. */
function getTurn(
    [firstY, firstX]: [number, number],
    [secondY, secondX]: [number, number],
): number {
    const across = firstX * secondY - firstY * secondX;
    const along = firstX * secondX + firstY * secondY;

    return Math.atan2(Math.max(0, across), along);
}

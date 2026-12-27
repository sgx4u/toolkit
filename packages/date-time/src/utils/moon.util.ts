import { radians, wrap360 } from "./angle.util.js";
import { toCenturies } from "./century.util.js";
import { readSun } from "./sun.util.js";

/**
 * The largest periodic terms of the moon's longitude, from Meeus,
 * "Astronomical Algorithms", table 47.A. Each row is the multiples of the
 * elongation, the sun's anomaly, the moon's anomaly and the moon's argument of
 * latitude, and the size of the term in millionths of a degree.
 */
const longitudeTerms: readonly (readonly [
    elongation: number,
    sunAnomaly: number,
    moonAnomaly: number,
    latitudeArgument: number,
    size: number,
])[] = [
    [0, 0, 1, 0, 6_288_774],
    [2, 0, -1, 0, 1_274_027],
    [2, 0, 0, 0, 658_314],
    [0, 0, 2, 0, 213_618],
    [0, 1, 0, 0, -185_116],
    [0, 0, 0, 2, -114_332],
    [2, 0, -2, 0, 58_793],
    [2, -1, -1, 0, 57_066],
    [2, 0, 1, 0, 53_322],
    [2, -1, 0, 0, 45_758],
    [0, 1, -1, 0, -40_923],
    [1, 0, 0, 0, -34_720],
    [0, 1, 1, 0, -30_383],
    [2, 0, 0, -2, 15_327],
    [0, 0, 1, 2, -12_528],
    [0, 0, 1, -2, 10_980],
    [4, 0, -1, 0, 10_675],
    [0, 0, 3, 0, 10_034],
    [4, 0, -2, 0, 8_548],
    [2, 1, -1, 0, -7_888],
    [2, 1, 0, 0, -6_766],
    [1, 0, -1, 0, -5_163],
    [1, 1, 0, 0, 4_987],
];

/**
 * How far the moon is ahead of the sun along the ecliptic at a timestamp, in
 * degrees from 0 to 360: 0 at the new moon and 180 at the full moon.
 */
export function getMoonElongation(timestamp: number): number {
    const century = toCenturies(timestamp);
    const meanLongitude =
        218.3164477 + century * (481_267.88123421 - 0.0015786 * century);
    const elongation = radians(
        297.8501921 + century * (445_267.1114034 - 0.0018819 * century),
    );
    const sunAnomaly = radians(357.5291092 + century * 35_999.0502909);
    const moonAnomaly = radians(
        134.9633964 + century * (477_198.8675055 + 0.0087414 * century),
    );
    const latitudeArgument = radians(
        93.272095 + century * (483_202.0175233 - 0.0036539 * century),
    );

    let correction = 0;
    for (const [d, m, a, f, size] of longitudeTerms) {
        correction +=
            size *
            Math.sin(
                d * elongation +
                    m * sunAnomaly +
                    a * moonAnomaly +
                    f * latitudeArgument,
            );
    }

    return wrap360(
        meanLongitude +
            correction / 1_000_000 -
            readSun(timestamp).longitudeDegrees,
    );
}

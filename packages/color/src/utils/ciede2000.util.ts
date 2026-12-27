import type { LabColorType } from "./lab.util.js";

/** 25^7, used by the G and Rc chroma terms. */
const twentyFiveToSeventh = 6_103_515_625;

/**
 * Returns the CIEDE2000 difference of two CIE L*a*b* colors, with kL = kC =
 * kH = 1.
 */
export function ciede2000(first: LabColorType, second: LabColorType): number {
    const chroma1 = Math.hypot(first.a, first.b);
    const chroma2 = Math.hypot(second.a, second.b);
    const chromaMean = (chroma1 + chroma2) / 2;
    const chromaMean7 = chromaMean ** 7;
    const g =
        0.5 *
        (1 - Math.sqrt(chromaMean7 / (chromaMean7 + twentyFiveToSeventh)));
    const a1Prime = (1 + g) * first.a;
    const a2Prime = (1 + g) * second.a;
    const chroma1Prime = Math.hypot(a1Prime, first.b);
    const chroma2Prime = Math.hypot(a2Prime, second.b);
    const hue1Prime = hueAngle(a1Prime, first.b, chroma1Prime);
    const hue2Prime = hueAngle(a2Prime, second.b, chroma2Prime);

    const deltaLightness = second.lightness - first.lightness;
    const deltaChroma = chroma2Prime - chroma1Prime;
    const deltaHueAngle = hueDifference(
        hue1Prime,
        hue2Prime,
        chroma1Prime,
        chroma2Prime,
    );
    const deltaHue =
        2 *
        Math.sqrt(chroma1Prime * chroma2Prime) *
        Math.sin(toRadians(deltaHueAngle) / 2);

    const lightnessMean = (first.lightness + second.lightness) / 2;
    const chromaPrimeMean = (chroma1Prime + chroma2Prime) / 2;
    const huePrimeMean = meanHue(
        hue1Prime,
        hue2Prime,
        chroma1Prime,
        chroma2Prime,
    );
    const t =
        1 -
        0.17 * Math.cos(toRadians(huePrimeMean - 30)) +
        0.24 * Math.cos(toRadians(2 * huePrimeMean)) +
        0.32 * Math.cos(toRadians(3 * huePrimeMean + 6)) -
        0.2 * Math.cos(toRadians(4 * huePrimeMean - 63));
    const deltaTheta = 30 * Math.exp(-(((huePrimeMean - 275) / 25) ** 2));
    const chromaPrimeMean7 = chromaPrimeMean ** 7;
    const rc =
        2 *
        Math.sqrt(chromaPrimeMean7 / (chromaPrimeMean7 + twentyFiveToSeventh));
    const lightnessWeight =
        1 +
        (0.015 * (lightnessMean - 50) ** 2) /
            Math.sqrt(20 + (lightnessMean - 50) ** 2);
    const chromaWeight = 1 + 0.045 * chromaPrimeMean;
    const hueWeight = 1 + 0.015 * chromaPrimeMean * t;
    const rt = -Math.sin(toRadians(2 * deltaTheta)) * rc;

    const lightnessTerm = deltaLightness / lightnessWeight;
    const chromaTerm = deltaChroma / chromaWeight;
    const hueTerm = deltaHue / hueWeight;

    return Math.sqrt(
        lightnessTerm ** 2 +
            chromaTerm ** 2 +
            hueTerm ** 2 +
            rt * chromaTerm * hueTerm,
    );
}

/** Returns the hue of a primed Lab color in degrees, or 0 when chroma is 0. */
function hueAngle(aPrime: number, b: number, chromaPrime: number): number {
    if (chromaPrime === 0) return 0;
    const hue = (Math.atan2(b, aPrime) * 180) / Math.PI;

    return hue >= 0 ? hue : hue + 360;
}

/** Returns the signed hue difference in degrees, or 0 when either chroma is 0. */
function hueDifference(
    hue1: number,
    hue2: number,
    chroma1: number,
    chroma2: number,
): number {
    if (chroma1 * chroma2 === 0) return 0;
    const difference = hue2 - hue1;
    if (Math.abs(difference) <= 180) return difference;

    return difference > 180 ? difference - 360 : difference + 360;
}

/** Returns the mean hue in degrees, following Sharma, Wu and Dalal. */
function meanHue(
    hue1: number,
    hue2: number,
    chroma1: number,
    chroma2: number,
): number {
    if (chroma1 * chroma2 === 0) return hue1 + hue2;
    const sum = hue1 + hue2;
    if (Math.abs(hue1 - hue2) <= 180) return sum / 2;

    return sum < 360 ? (sum + 360) / 2 : (sum - 360) / 2;
}

/** Converts degrees to radians. */
function toRadians(degrees: number): number {
    return (degrees * Math.PI) / 180;
}

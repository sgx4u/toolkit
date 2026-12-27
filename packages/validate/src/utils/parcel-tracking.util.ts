import type { ParcelCarrierType } from "../get-parcel-carrier/get-parcel-carrier.type.js";
import { isCountryCode } from "../is-country-code/is-country-code.js";
import { toAsciiUpperCase } from "./ascii-case.util.js";
import { stripSpacesAndHyphens } from "./space.util.js";
import { weightedSum } from "./weighted-sum.util.js";

/** The rule of each carrier, in the order in which they are tried. */
const carrierRules: Readonly<
    Record<ParcelCarrierType, (compact: string) => boolean>
> = {
    ups: isUpsTrackingNumber,
    usps: isUspsTrackingNumber,
    fedex: isFedexTrackingNumber,
    dhl: isDhlTrackingNumber,
    amazon: isAmazonTrackingNumber,
    postal: isS10TrackingNumber,
};

/**
 * Names the first carrier whose tracking-number rule `text` passes.
 *
 * Spaces and hyphens are ignored. Letters are read without ASCII case.
 */
export function detectParcelCarrier(
    text: string,
): ParcelCarrierType | undefined {
    const compact = compactTrackingText(text);

    return (Object.keys(carrierRules) as ParcelCarrierType[]).find((carrier) =>
        carrierRules[carrier](compact),
    );
}

/** Whether `text` passes `carrier`'s rule. An unknown carrier has none. */
export function matchesParcelCarrier(text: string, carrier: string): boolean {
    return (
        Object.hasOwn(carrierRules, carrier) &&
        carrierRules[carrier as ParcelCarrierType](compactTrackingText(text))
    );
}

/** `text` without spaces and hyphens, with ASCII letters upper-cased. */
function compactTrackingText(text: string): string {
    return toAsciiUpperCase(stripSpacesAndHyphens(text));
}

/** Whether `compact` is a UPS `1Z` tracking number. */
function isUpsTrackingNumber(compact: string): boolean {
    return (
        /^1Z[\dA-Z]{15}\d$/.test(compact) && passesMod10(compact.slice(2), 1, 2)
    );
}

/** Whether `compact` is a USPS 20- or 22-digit number or a UPU S10 number. */
function isUspsTrackingNumber(compact: string): boolean {
    // Without its `91`, a 20-digit number is checked as if it had one.
    if (/^\d{20}$/.test(compact)) {
        return (
            passesMod10(compact, 3, 1) ||
            (!/^9[1-5]/.test(compact) && passesMod10(`91${compact}`, 3, 1))
        );
    }
    if (/^9[1-5]\d{20}$/.test(compact)) return passesMod10(compact, 3, 1);

    return compact.endsWith("US") && isS10TrackingNumber(compact);
}

/** Whether `compact` is a FedEx tracking number of a known form. */
function isFedexTrackingNumber(compact: string): boolean {
    if (/^\d{12}$/.test(compact)) {
        const sum = weightedSum(compact.slice(0, 11), {
            weights: [3, 1, 7],
            modulus: 11,
        });

        return sum % 10 === Number(compact.charAt(11));
    }
    if (/^\d{15}$/.test(compact)) return passesMod10(compact, 1, 3);
    if (/^\d{20}$/.test(compact)) {
        const whole = compact.startsWith("92") ? compact : `92${compact}`;

        return passesMod10(whole, 3, 1);
    }
    if (/^92\d{20}$/.test(compact)) return passesMod10(compact, 3, 1);

    return /^96\d{20}$/.test(compact) && passesMod10(compact.slice(7), 1, 3);
}

/** Whether `compact` is a DHL Express waybill or a DHL `JD` piece number. */
function isDhlTrackingNumber(compact: string): boolean {
    if (/^JD\d{18}$/.test(compact)) return true;

    return (
        /^\d{10}$/.test(compact) &&
        Number(compact.slice(0, 9)) % 7 === Number(compact.charAt(9))
    );
}

/** Whether `compact` is an Amazon `TBA` number. */
function isAmazonTrackingNumber(compact: string): boolean {
    return /^TBA\d{12}$/.test(compact);
}

/** Whether `compact` is a UPU S10 number that ends in an ISO country code. */
function isS10TrackingNumber(compact: string): boolean {
    if (!/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(compact)) return false;
    if (!isCountryCode({ text: compact.slice(11), format: "alpha-2" })) {
        return false;
    }

    const remainder = weightedSum(compact.slice(2, 10), {
        weights: [8, 6, 4, 2, 3, 5, 9, 7],
        modulus: 11,
    });
    const check = remainder === 0 ? 5 : (11 - remainder) % 10;

    return check === Number(compact.charAt(10));
}

/**
 * Whether the last digit of `text` brings the sum of the others to a multiple
 * of 10. The first character has the weight `even`, the next one `odd`, and so
 * on. A letter counts as `(code - 3) % 10`.
 */
function passesMod10(text: string, even: number, odd: number): boolean {
    let sum = Number(text.at(-1));
    for (let index = 0; index < text.length - 1; index += 1) {
        const character = text.charAt(index);
        const value = /\d/.test(character)
            ? Number(character)
            : (character.charCodeAt(0) - 3) % 10;
        sum += value * (index % 2 === 0 ? even : odd);
    }

    return sum % 10 === 0;
}

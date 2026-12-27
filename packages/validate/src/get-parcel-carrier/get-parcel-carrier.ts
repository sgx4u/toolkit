import { detectParcelCarrier } from "../utils/parcel-tracking.util.js";
import type { ParcelCarrierType } from "./get-parcel-carrier.type.js";

/**
 * Names the carrier of a parcel tracking number.
 *
 * Spaces and hyphens are ignored. Letters are read without ASCII case,
 * as `isVin` reads a VIN. The formats, with their check digits, are below.
 * Positions are counted from 0, so the first character is an even one.
 *
 * - UPS: `1Z` and 16 letters or digits. The last character is a mod-10 check
 *   digit over the 15 characters after `1Z`, with letters mapped by
 *   `(code - 3) % 10`. Even positions of that serial have weight 1 and odd
 *   positions have weight 2.
 * - FedEx: 12-digit Express (weighted sum, then mod 11, then mod 10); 15-digit
 *   Ground (mod 10, even weight 1, odd weight 3); 20-digit SmartPost (mod 10,
 *   even weight 3, odd weight 1, with `92` prepended unless the serial already
 *   starts with `92`); 22-digit SmartPost starting `92` (the same SmartPost mod
 *   10); 22-digit Ground starting `96` (mod 10 over the 14-digit serial, even
 *   weight 1, odd weight 3).
 * - USPS: any 20-digit number whose last digit is the mod-10 check of the first
 *   19 (even weight 3, odd weight 1), and a 20-digit number that fails that
 *   check but passes it after `91` is prepended when the first 19 digits do not
 *   start with `9[1-5]`; 22-digit IMpb starting `9[1-5]` (the same mod 10 over
 *   the first 21 digits); the international postal form below, ending in `US`.
 *   A 26-digit or 34-digit USPS number is not read.
 * - DHL: a 10-digit Express waybill whose last digit is the first nine modulo
 *   7, or a piece number of `JD` and 18 digits, without a check digit.
 * - Amazon: `TBA` and 12 digits, without a check digit.
 * - `"postal"`: the international postal form of UPU S10, two letters, eight
 *   digits, a mod-11 check digit and an ISO 3166-1 country code, such as `GB`
 *   for Royal Mail or `IN` for India Post. With `US` it is `"usps"`. The
 *   domestic numbers of these operators are not read.
 *
 * A 20-digit number can fit both USPS and FedEx SmartPost. A 22-digit number
 * that starts with `92` and passes the shared mod-10 check fits both as well. A
 * 20- or 22-digit IMpb-shaped number is printed and tracked by USPS even when
 * FedEx SmartPost or Ground Economy hands it over, so this function returns
 * `"usps"` for any number that passes both the USPS and the FedEx rule. The
 * first match is taken in the order UPS, USPS, FedEx, DHL, Amazon, postal.
 * Empty text, a failed check digit and a shape no carrier knows give
 * `undefined`. Nothing throws and no input is mutated.
 *
 * @returns The carrier, or `undefined` when no known rule accepts the text.
 *
 * @example
 * getParcelCarrier("1Z5R89390357567127") // "ups"
 * getParcelCarrier("986578788855") // "fedex"
 * getParcelCarrier("9101123456789000000013") // "usps"
 * getParcelCarrier("RB123456785US") // "usps"
 * getParcelCarrier("3318810025") // "dhl"
 * getParcelCarrier("JD014600006281230701") // "dhl"
 * getParcelCarrier("TBA123456789000") // "amazon"
 * getParcelCarrier("EE123456785KR") // "postal"
 * getParcelCarrier("9261292700768711948021") // "usps"
 * getParcelCarrier("") // undefined
 * @see {@link isTrackingNumber} Reports whether the text is a tracking number.
 */
export function getParcelCarrier(text: string): ParcelCarrierType | undefined {
    return detectParcelCarrier(text);
}

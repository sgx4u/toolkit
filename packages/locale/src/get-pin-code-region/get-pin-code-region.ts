import { readPinCode } from "../utils/read-pin-code.util.js";
import type { PinCodeRegionType } from "./get-pin-code-region.type.js";

const regions = [
    "Northern",
    "Northern",
    "Western",
    "Western",
    "Southern",
    "Southern",
    "Eastern",
    "Eastern",
    "Army Postal Service",
];

// First and last two digits of each circle, from India Post's PIN page,
// checked 2026-11-30: https://uat.indiapost.gov.in/MBE/Pages/Content/Pincode.aspx
// Telangana is from the All India Pincode Directory on data.gov.in, updated
// 2025-10-03 and checked 2026-12-23, where the offices under 50 are in the
// Telangana circle.
const circles: readonly (readonly [number, number, string])[] = [
    [11, 11, "Delhi"],
    [12, 13, "Haryana"],
    [14, 16, "Punjab"],
    [17, 17, "Himachal Pradesh"],
    [18, 19, "Jammu & Kashmir"],
    [20, 28, "Uttar Pradesh and Uttarakhand"],
    [30, 34, "Rajasthan"],
    [36, 39, "Gujarat"],
    [40, 44, "Maharashtra"],
    [45, 49, "Madhya Pradesh and Chhattisgarh"],
    [50, 50, "Telangana"],
    [51, 53, "Andhra Pradesh"],
    [56, 59, "Karnataka"],
    [60, 64, "Tamil Nadu"],
    [67, 69, "Kerala"],
    [70, 74, "West Bengal"],
    [75, 77, "Odisha"],
    [78, 78, "Assam"],
    [79, 79, "North Eastern"],
    [80, 85, "Bihar and Jharkhand"],
    [90, 99, "Army Postal Service"],
];

/**
 * Reads the postal region and circle of an Indian PIN code.
 *
 * A PIN is six digits that do not start with `0`, written together or as
 * `"110 001"`, with spaces around it allowed. Other text gives `undefined`.
 * It does not show that a post office uses the code. Nothing throws.
 *
 * A postal circle is an area of India Post, not a state: Goa is in the
 * Maharashtra circle and Sikkim in the West Bengal circle. Use
 * `getPinCodeStates` for the state.
 *
 * @example
 * getPinCodeRegion("110001") // { region: "Northern", circle: "Delhi" }
 * getPinCodeRegion("350 001") // { region: "Western", circle: undefined }
 * getPinCodeRegion("070001") // undefined
 * @see {@link getPinCodeStates} Finds the state of a PIN code.
 * @see {@link getPinCodeDistricts} Finds the districts of a PIN code.
 */
export function getPinCodeRegion(text: string): PinCodeRegionType | undefined {
    const pinCode = readPinCode(text);
    if (pinCode === undefined) return undefined;

    const prefix = Number(pinCode.slice(0, 2));
    const circle = circles.find(
        ([first, last]) => prefix >= first && prefix <= last,
    )?.[2];

    return { region: regions[Number(pinCode.charAt(0)) - 1]!, circle };
}

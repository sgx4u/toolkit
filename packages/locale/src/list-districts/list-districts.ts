import { districtNames } from "../data/district-names.data.js";
import { getGstStateCode } from "../get-gst-state-code/get-gst-state-code.js";

/**
 * Lists the districts of an Indian state or union territory.
 *
 * Use it to fill the district list of an address form after the state is
 * chosen, or to check that a district belongs to its state. `state` is anything
 * `getGstStateCode` reads: a name, two letters or a GST code. The districts are
 * in the order of their names, and each name is in English.
 *
 * Some names, such as `Bilaspur` and `Pratapgarh`, are districts of two
 * states, so a district is only known together with its state. The list is a
 * dated copy of the government's, so a later new or renamed district is not in
 * it. A state that is not known and code `97`, Other Territory, give an empty
 * list. Nothing throws.
 *
 * @returns A new list.
 * @example
 * listDistricts("Goa") // ["Kushavati", "North Goa", "South Goa"]
 * listDistricts("KL").length // 14
 * listDistricts("Bengaluru") // []
 * @see {@link getPinCodeDistricts} Finds the district of a PIN code, to preselect.
 * @see {@link listGstStates} Lists every state with its code.
 */
export function listDistricts(state: string): string[] {
    const code = getGstStateCode(state);

    return code === undefined ? [] : (districtNames[code]?.split("|") ?? []);
}

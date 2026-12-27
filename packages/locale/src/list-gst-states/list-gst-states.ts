import { gstinStateNameByCode } from "../data/gstin-state-names.data.js";
import type { GstStateType } from "./list-gst-states.type.js";

/**
 * Lists the states and union territories of GST with their two-digit codes.
 *
 * Use it to fill a place of supply list, whose value `calculateGst` takes, or
 * to name the state of a stored code. The list is in the order of the names
 * and has `97`, Other Territory. It leaves out `25`, which is one territory
 * with `26`.
 *
 * @returns A new list of new objects.
 * @example
 * listGstStates()[0] // { code: "35", name: "Andaman and Nicobar" }
 * listGstStates().find(({ code }) => code === "27")?.name // "Maharashtra"
 * @see {@link getGstStateCode} Finds the code of a state by its name.
 * @see {@link listDistricts} Lists the districts of a state.
 * @see {@link calculateGst} Splits an amount into its taxable value and tax.
 */
export function listGstStates(): GstStateType[] {
    return Object.entries(gstinStateNameByCode)
        .filter(([code]) => code !== "25")
        .map(([code, name]) => ({ code, name }))
        .sort((first, second) => first.name.localeCompare(second.name, "en"));
}

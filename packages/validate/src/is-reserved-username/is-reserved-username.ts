import { reservedUsernames } from "../data/reserved-usernames.data.js";
import { toAsciiLowerCase } from "../utils/ascii-case.util.js";

let names: Set<string> | undefined;

/**
 * Reports whether a username or subdomain should be kept from sign-up.
 *
 * The table is the reserved-usernames list of route, system and role names
 * such as `admin`, `root`, `api`, `www`, `login`, `support` and `settings`.
 * Matching ignores ASCII case. A name that is not on the list and empty
 * text give `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isReservedUsername("admin") // true
 * isReservedUsername("Admin") // true
 * isReservedUsername("jane") // false
 * isReservedUsername("") // false
 */
export function isReservedUsername(text: string): boolean {
    return readNames().has(toAsciiLowerCase(text));
}

/** The reserved-name set, built on the first call. */
function readNames(): Set<string> {
    names ??= new Set(reservedUsernames.split("\n"));

    return names;
}

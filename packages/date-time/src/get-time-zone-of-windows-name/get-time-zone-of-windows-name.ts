import { findWindowsTimeZone } from "../utils/windows-time-zone.util.js";

/**
 * Returns the IANA time zone of a Windows zone name, such as the one an
 * Outlook or Exchange invitation carries.
 *
 * The answer is the default zone that Unicode CLDR gives the Windows name,
 * so `Pacific Standard Time` is `America/Los_Angeles` also for a user in
 * Canada. CLDR keeps some older IANA spellings, such as `Asia/Calcutta`,
 * which `Intl` accepts. The name is matched exactly, with its case and
 * spaces. Any other text, an IANA name included, gives `undefined`.
 *
 * @returns The IANA zone, or `undefined` when the text is not a Windows zone name.
 * @example
 * getTimeZoneOfWindowsName("India Standard Time") // "Asia/Calcutta"
 * getTimeZoneOfWindowsName("W. Europe Standard Time") // "Europe/Berlin"
 * getTimeZoneOfWindowsName("Mars Standard Time") // undefined
 * @see {@link normalizeTimeZone} Returns the current name of an older one.
 * @see {@link parseIcsCalendar} Reads calendars, and takes these names as a `TZID`.
 * @see {@link isValidTimeZone} Tests whether a zone name can be used.
 */
export function getTimeZoneOfWindowsName(name: string): string | undefined {
    return findWindowsTimeZone(name);
}

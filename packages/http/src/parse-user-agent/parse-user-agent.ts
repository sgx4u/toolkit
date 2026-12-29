import {
    botPattern,
    browserPatterns,
    operatingSystemPatterns,
    windowsVersions,
} from "../data/user-agent.data.js";
import type { UserAgentEntryType } from "./parse-user-agent.type.js";

/** Longer than any real browser sends, and short enough to search quickly. */
const maximumLength = 1024;

/**
 * Reads a `User-Agent` header: the browser, the system, the kind of device and
 * whether it is a bot.
 *
 * Use it for a "Chrome on Windows" line, a login alert or to leave crawlers out
 * of counts, not for security: a client can send any text. Browsers also freeze
 * parts of it, so Windows 11 says `10`, macOS stays at `10.15.7`, Chrome on
 * Android says Android `10`, and an iPad may say it is a Mac. Only the first
 * 1024 characters are read. An unknown or empty text gives only
 * `isBot: false`. Nothing throws.
 * Unlike `ua-parser-js`, it names no device model or engine, and it
 * marks bots.
 *
 * @example
 * parseUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0")
 * // { isBot: false, browser: "Edge", browserVersion: "131.0.0.0", operatingSystem: "Windows", operatingSystemVersion: "10", deviceType: "desktop" }
 * parseUserAgent("Googlebot/2.1 (+http://www.google.com/bot.html)") // { isBot: true }
 * parseUserAgent("") // { isBot: false }
 */
export function parseUserAgent(userAgent: string): UserAgentEntryType {
    const text = userAgent.slice(0, maximumLength);
    const result: UserAgentEntryType = { isBot: botPattern.test(text) };

    for (const [browser, pattern] of browserPatterns) {
        const match = pattern.exec(text);
        if (match === null) continue;
        result.browser = browser;
        result.browserVersion = match[1]!;
        break;
    }

    for (const [system, pattern] of operatingSystemPatterns) {
        const match = pattern.exec(text);
        if (match === null) continue;
        result.operatingSystem = system;
        const version = match[1]?.replaceAll("_", ".");
        if (version !== undefined) {
            result.operatingSystemVersion =
                system === "Windows"
                    ? (windowsVersions[version] ?? version)
                    : version;
        }

        const deviceType = readDeviceType(system, text);
        if (deviceType !== undefined) result.deviceType = deviceType;
        break;
    }

    return result;
}

/** The kind of device that runs the system. */
function readDeviceType(
    system: string,
    text: string,
): UserAgentEntryType["deviceType"] {
    if (/\biPad\b|\bTablet\b/.test(text)) return "tablet";
    if (/\b(?:SmartTV|SMART-TV)\b/i.test(text)) return undefined;
    // An Android tablet leaves "Mobile" out.
    if (system === "Android") {
        return /\bMobile\b/.test(text) ? "mobile" : "tablet";
    }

    return system === "iOS" ? "mobile" : "desktop";
}

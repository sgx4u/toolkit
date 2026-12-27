import { describe, expect, it } from "vitest";
import * as phoneTopic from "./topics/phone.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells that apart from a
 * linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    `${"a.".repeat(12_500)}${" ".repeat(12_500)}${"<".repeat(12_500)}${"@".repeat(12_500)}${"(".repeat(12_500)}${")".repeat(12_500)}`,
    "[".repeat(hostileLength),
    "{".repeat(hostileLength),
    "![ ".repeat(Math.floor(hostileLength / 3)),
    "[a](".repeat(25_000),
    "[](".repeat(Math.floor(hostileLength / 3)),
    "1".repeat(hostileLength),
    "1 ".repeat(hostileLength / 2),
    "+1-".repeat(Math.floor(hostileLength / 3)),
    " ".repeat(hostileLength),
    "(".repeat(hostileLength / 2) + "1".repeat(hostileLength / 2),
    "1:00 2/3 ".repeat(Math.floor(hostileLength / 9)),
    "( ".repeat(hostileLength / 2),
    "+ ".repeat(hostileLength / 2),
    "0-1-1 ".repeat(Math.floor(hostileLength / 6)),
    `1 ${"\u200b".repeat(hostileLength)}`,
    `1 ${"\u200e".repeat(hostileLength)}`,
    "1/".repeat(hostileLength / 2),
    "1-2 (".repeat(hostileLength / 5),
];

const functionNames = Object.entries(phoneTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            const call = (
                phoneTopic as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const text of hostileTexts) {
                const started = performance.now();
                expect(() => call(argumentFor(name, text))).not.toThrow();
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );
});

/** Builds a typed argument that carries `text` for `name`. */
function argumentFor(name: string, text: string): unknown {
    if (name === "findPhoneNumbers") return { text, countries: ["US"] };
    if (name === "formatPartialPhoneNumber") return { text, country: "US" };
    if (name === "getPartialPhoneNumberCountry") return `+1${text}`;
    if (name === "isPhoneNumber" || name === "parsePhoneNumber") {
        return { text, country: "US" };
    }
    if (name === "formatPhoneNumber") {
        return { text, country: "US", format: "e164" };
    }

    return text;
}

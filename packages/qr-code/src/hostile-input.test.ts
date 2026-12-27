import { describe, expect, it } from "vitest";
import * as qrCodePackage from "./index.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    "1".repeat(hostileLength),
    // Each character needs another set of Code 128 than the one before it.
    "\u0001a".repeat(hostileLength / 2),
    // Every character is escaped.
    "<&;:".repeat(hostileLength / 4),
    // The longest texts that still make a code.
    "1".repeat(7089),
    "a".repeat(2953),
    "&".repeat(2331),
];

/**
 * The argument made of the hostile text, for the exports that do not take a
 * text alone.
 */
const toArgument: Record<string, (text: string) => unknown> = {
    // WEP takes a password of any length, so all of it is escaped.
    formatWifiQrText: (text) => ({
        ssid: "a",
        password: text,
        security: "wep",
    }),
};

const functionNames = Object.entries(qrCodePackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            const call = (
                qrCodePackage as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const text of hostileTexts) {
                const started = performance.now();
                const argument = toArgument[name]?.(text) ?? text;
                expect(() => call(argument)).not.toThrow();
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );
});

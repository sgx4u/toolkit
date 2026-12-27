import { describe, expect, it } from "vitest";
import * as indiaTopic from "./topics/india.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    "1".repeat(hostileLength),
    " ".repeat(hostileLength),
    `${"a ".repeat(hostileLength / 2)}1`,
    `a${"\u0301\u0323".repeat(hostileLength / 2)}`,
    `upi://pay?pa=shop@okaxis&am=1.${"0".repeat(hostileLength)}x`,
    `upi://pay?${"&".repeat(hostileLength)}`,
];

// calculateGst and formatUpiLink take an arguments object, not a text.
const objectFunctionNames = new Set(["calculateGst", "formatUpiLink"]);

// listGstStates takes no argument.
const functionNames = Object.entries(indiaTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .filter((name) => !objectFunctionNames.has(name))
    .filter((name) => name !== "listGstStates")
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            const call = indiaTopic[name as keyof typeof indiaTopic] as (
                text: string,
            ) => unknown;

            for (const text of hostileTexts) {
                const started = performance.now();
                expect(call(text) ?? []).toEqual([]);
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );

    it.each([...objectFunctionNames])(
        "%s finishes 100,000 characters in every text field",
        (name) => {
            const call = indiaTopic[name as keyof typeof indiaTopic] as (
                fields: unknown,
            ) => unknown;

            for (const text of hostileTexts) {
                const started = performance.now();
                call({
                    amount: 100,
                    rate: 18,
                    supplierStateCode: text,
                    placeOfSupplyStateCode: text,
                    isInterState: true,
                    payeeAddress: text,
                    payeeName: text,
                    note: text,
                    reference: text,
                    merchantCode: text,
                });
                call({ payeeAddress: "shop@okaxis", payeeName: text });
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );
});

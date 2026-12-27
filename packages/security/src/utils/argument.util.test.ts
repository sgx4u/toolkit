import { describe, expect, it } from "vitest";
import {
    assertWholeNumber,
    getSecretBytes,
    getTimeInMilliseconds,
    getTimeInSeconds,
} from "./argument.util.js";

const check = (value: number): void =>
    assertWholeNumber({
        functionName: "f",
        name: "n",
        value,
        minimum: 1,
        maximum: 2,
    });

describe("argument utils", () => {
    it("takes a whole number in the range only", () => {
        expect(() => check(2)).not.toThrow();
        expect(() => check(3)).toThrow(
            new RangeError(
                "f: n must be a whole number from 1 to 2, received 3",
            ),
        );
    });

    it("reads a moment", () => {
        expect(getTimeInMilliseconds("f", new Date(5))).toBe(5);
        expect(() => getTimeInMilliseconds("f", -1)).toThrow(RangeError);
        expect(getTimeInSeconds("f", new Date(1999))).toBe(1);
        expect(() => getTimeInSeconds("f", Number.NaN)).toThrow(
            "f: now must be a valid moment from 1970 on, received NaN",
        );
    });

    it("measures a secret in bytes", () => {
        expect(
            getSecretBytes({
                functionName: "f",
                name: "s",
                secret: "é",
                minimumBytes: 2,
            }),
        ).toHaveLength(2);
    });
});

import { describe, expect, it } from "vitest";
import { isAbaRoutingNumber } from "./is-aba-routing-number.js";

describe("isAbaRoutingNumber", () => {
    it("accepts published routing numbers", () => {
        expect(isAbaRoutingNumber("021000021")).toBe(true);
        expect(isAbaRoutingNumber("011000015")).toBe(true);
        expect(isAbaRoutingNumber("111000025")).toBe(true);
        expect(isAbaRoutingNumber("210000007")).toBe(true);
        expect(isAbaRoutingNumber("610000005")).toBe(true);
        expect(isAbaRoutingNumber("800000006")).toBe(true);
    });

    it("rejects a bad prefix, a failed checksum and separators", () => {
        expect(isAbaRoutingNumber("131000021")).toBe(false);
        expect(isAbaRoutingNumber("021000022")).toBe(false);
        expect(isAbaRoutingNumber("021-000-021")).toBe(false);
        expect(isAbaRoutingNumber("000000000")).toBe(false);
        expect(isAbaRoutingNumber("")).toBe(false);
    });
});

import { describe, expect, it } from "vitest";
import { isPublicAddress } from "./public-address.util.js";

describe("isPublicAddress", () => {
    it.each([
        "168.63.129.16",
        "::ffff:168.63.129.16",
        "::ffff:a83f:8110",
        "::a83f:8110",
        "64:ff9b::a83f:8110",
        "2002:a83f:8110::1",
        "10.0.0.5",
        "::1",
        "a.test",
        "",
    ])("refuses %j", (address) => {
        expect(isPublicAddress(address)).toBe(false);
    });

    it.each([
        "93.184.215.14",
        "168.63.129.17",
        "2606:4700:4700::1111",
        "::ffff:8.8.8.8",
    ])("accepts %j", (address) => {
        expect(isPublicAddress(address)).toBe(true);
    });
});

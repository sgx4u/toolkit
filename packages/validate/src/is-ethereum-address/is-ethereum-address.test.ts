import { describe, expect, it } from "vitest";
import { isEthereumAddress } from "./is-ethereum-address.js";

describe("isEthereumAddress", () => {
    it("accepts the 0x shape in any hex case", () => {
        expect(
            isEthereumAddress("0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed"),
        ).toBe(true);
        expect(
            isEthereumAddress("0x5aaeb6053f3e94c9b9a09f33669435e7ef1beaed"),
        ).toBe(true);
        expect(
            isEthereumAddress("0x5AAEB6053F3E94C9B9A09F33669435E7EF1BEAED"),
        ).toBe(true);
    });

    it("rejects a missing prefix, a wrong length and empty text", () => {
        expect(
            isEthereumAddress("5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed"),
        ).toBe(false);
        expect(
            isEthereumAddress("0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAe"),
        ).toBe(false);
        expect(
            isEthereumAddress("0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed00"),
        ).toBe(false);
        expect(
            isEthereumAddress("1x5aaeb6053f3e94c9b9a09f33669435e7ef1beaed"),
        ).toBe(false);
        expect(
            isEthereumAddress("0y5aaeb6053f3e94c9b9a09f33669435e7ef1beaed"),
        ).toBe(false);
        expect(
            isEthereumAddress("0x5aaeb6053f3e94c9b9a09f33669435e7ef1beaeg"),
        ).toBe(false);
        expect(
            isEthereumAddress("0X5AAEB6053F3E94C9B9A09F33669435E7EF1BEAED"),
        ).toBe(false);
        expect(isEthereumAddress("")).toBe(false);
    });
});

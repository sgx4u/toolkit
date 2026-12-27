import { describe, expect, it } from "vitest";
import { parseGstin } from "./parse-gstin.js";

describe("parseGstin", () => {
    it("reads the parts, ignoring case, spaces and hyphens", () => {
        expect(parseGstin(" 27-abcpd1234f 1zc ")).toEqual({
            gstin: "27ABCPD1234F1ZC",
            stateCode: "27",
            stateName: "Maharashtra",
            pan: "ABCPD1234F",
            entityNumber: "1",
            checkCharacter: "C",
        });
    });

    it.each([
        ["25ABCCD1234A1ZH", "Dadra and Nagar Haveli and Daman and Diu"],
        ["26ABCHD1234B1Z3", "Dadra and Nagar Haveli and Daman and Diu"],
        ["97ABCFA1234C1ZZ", "Other Territory"],
        ["38ABCGD1234D1ZW", "Ladakh"],
        ["01ABCTD1234E1ZK", "Jammu and Kashmir"],
    ])("names the state of %s", (gstin, stateName) => {
        expect(parseGstin(gstin)?.stateName).toBe(stateName);
    });

    it.each([
        "",
        "ABCPD1234F",
        "27ABCDD1234F1ZC",
        "27ABCPD1234F1ZD",
        "27ABCPD1234F0ZC",
        "27ABCPD1234F1AC",
    ])("rejects %j", (text) => {
        expect(parseGstin(text)).toBeUndefined();
    });
});

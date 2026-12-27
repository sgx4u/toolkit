import { describe, expect, it } from "vitest";
import { isTopLevelDomain } from "./is-top-level-domain.js";

describe("isTopLevelDomain", () => {
    it("accepts IANA labels in either case and both IDN forms", () => {
        expect(isTopLevelDomain("com")).toBe(true);
        expect(isTopLevelDomain("COM")).toBe(true);
        expect(isTopLevelDomain("xn--p1ai")).toBe(true);
        expect(isTopLevelDomain("XN--P1AI")).toBe(true);
        expect(isTopLevelDomain("рф")).toBe(true);
        expect(isTopLevelDomain("公司")).toBe(true);
    });

    it("rejects a hostname, an unknown label and empty text", () => {
        expect(isTopLevelDomain("example.com")).toBe(false);
        expect(isTopLevelDomain(".com")).toBe(false);
        expect(isTopLevelDomain("notatld")).toBe(false);
        expect(isTopLevelDomain("")).toBe(false);
        expect(isTopLevelDomain("。")).toBe(false);
        expect(isTopLevelDomain("[рф]")).toBe(false);
        expect(isTopLevelDomain("рф/x")).toBe(false);
        expect(isTopLevelDomain("рф:80")).toBe(false);
        expect(isTopLevelDomain("a@рф")).toBe(false);
        expect(isTopLevelDomain("рф ")).toBe(false);
        expect(isTopLevelDomain("\u0301")).toBe(false);
    });
});

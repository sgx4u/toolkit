import { describe, expect, it } from "vitest";
import { getTextDirection } from "./get-text-direction.js";

describe("getTextDirection", () => {
    it("uses the first strong character", () => {
        expect(getTextDirection("Hello")).toBe("ltr");
        expect(getTextDirection("مرحبا")).toBe("rtl");
        expect(getTextDirection("שלום")).toBe("rtl");
        expect(getTextDirection("123")).toBeUndefined();
        expect(getTextDirection("")).toBeUndefined();
        expect(getTextDirection("!Hello")).toBe("ltr");
    });

    it("skips an isolate when reading the first strong character", () => {
        expect(getTextDirection("\u2067שלום\u2069 Hello")).toBe("ltr");
    });

    it("ignores the end of an isolate that never started", () => {
        expect(getTextDirection("\u2069Hello")).toBe("ltr");
    });

    it("can decide by majority", () => {
        expect(getTextDirection({ text: "abc אב", rule: "majority" })).toBe(
            "ltr",
        );
        expect(getTextDirection({ text: "a אבג", rule: "majority" })).toBe(
            "rtl",
        );
    });

    it("breaks a majority tie with the first strong character", () => {
        expect(getTextDirection({ text: "a א", rule: "majority" })).toBe("ltr");
        expect(getTextDirection({ text: "א a", rule: "majority" })).toBe("rtl");
    });

    it("skips isolates when counting the majority", () => {
        expect(
            getTextDirection({
                text: "\u2067שלום\u2069 a",
                rule: "majority",
            }),
        ).toBe("ltr");
        expect(
            getTextDirection({ text: "123", rule: "majority" }),
        ).toBeUndefined();
    });

    it("skips a first strong isolate", () => {
        expect(getTextDirection("\u2068שלום\u2069 a")).toBe("ltr");
        expect(getTextDirection("\u2066abc\u2069 שלום")).toBe("rtl");
    });
});

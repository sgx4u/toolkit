import { describe, expect, it } from "vitest";
import { findSkinToneEntry, writeSkinTone } from "./skin-tone.util.js";

describe("findSkinToneEntry", () => {
    it("finds the entry from any form", () => {
        const wave = { base: "👋", template: "👋*" };
        expect(findSkinToneEntry("👋")).toEqual(wave);
        expect(findSkinToneEntry("👋🏽")).toEqual(wave);
        expect(findSkinToneEntry("🫱🏻‍🫲🏼")?.base).toBe("🤝");
        expect(findSkinToneEntry("😀")).toBeUndefined();
        expect(findSkinToneEntry("")).toBeUndefined();
    });
});

describe("writeSkinTone", () => {
    it("puts the tone at every place", () => {
        const entry = findSkinToneEntry("🧑‍🤝‍🧑")!;
        expect(writeSkinTone(entry, "dark")).toBe("🧑🏿‍🤝‍🧑🏿");
    });
});

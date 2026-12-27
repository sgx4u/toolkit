import { describe, expect, it } from "vitest";
import { getShortcodesByEmoji } from "./shortcode.util.js";

describe("getShortcodesByEmoji", () => {
    it("lists the preferred shortcode first", () => {
        expect(getShortcodesByEmoji().get("👍")).toEqual(["+1", "thumbsup"]);
        expect(getShortcodesByEmoji().get("\u2764")?.[0]).toBe("heart");
    });
});

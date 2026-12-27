import { describe, expect, it } from "vitest";
import { listEmojis } from "./list-emojis.js";

describe("listEmojis", () => {
    it("lists every emoji in Unicode order", () => {
        const list = listEmojis();
        expect(list[0]).toEqual({
            emoji: "😀",
            name: "grinning face",
            group: "Smileys & Emotion",
            shortcodes: ["grinning"],
            hasSkinTones: false,
            version: 1,
        });
        expect([...new Set(list.map((item) => item.group))]).toEqual([
            "Smileys & Emotion",
            "People & Body",
            "Animals & Nature",
            "Food & Drink",
            "Travel & Places",
            "Activities",
            "Objects",
            "Symbols",
            "Flags",
        ]);
    });

    it("lists one group and marks skin tones", () => {
        const people = listEmojis({ group: "People & Body" });
        expect(people.every((item) => item.group === "People & Body")).toBe(
            true,
        );
        expect(people[0]).toMatchObject({ emoji: "👋", hasSkinTones: true });
    });

    it("gives a separate list on each call", () => {
        const first = listEmojis();
        first[0]!.shortcodes.push("x");
        first[0]!.name = "x";
        expect(listEmojis()[0]).toMatchObject({
            name: "grinning face",
            shortcodes: ["grinning"],
        });
    });

    it("leaves out emoji of a later version", () => {
        const all = listEmojis();
        expect(all.find((item) => item.emoji === "🙂‍↔️")?.version).toBe(15.1);
        expect(all.find((item) => item.emoji === "1️⃣")?.version).toBe(0.6);
        expect(all.every((item) => item.version >= 0.6)).toBe(true);

        const old = listEmojis({ maximumVersion: 15.1 });
        expect(old.length).toBeLessThan(all.length);
        expect(Math.max(...old.map((item) => item.version))).toBe(15.1);
        expect(
            listEmojis({ maximumVersion: 1, group: "Flags" }).length,
        ).toBeGreaterThan(0);
    });
});

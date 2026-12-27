import { describe, expect, it } from "vitest";
import { skippedDaysOf } from "./skipped-days.util.js";

describe("skippedDaysOf", () => {
    it("finds the day a zone lost at the date line", () => {
        expect(skippedDaysOf("Pacific/Apia")).toContain(
            Date.UTC(2011, 11, 30) / 86_400_000,
        );
        expect(skippedDaysOf("Europe/Paris")).toEqual([]);
    });

    it("forgets old zones when it is full, so input cannot grow it without bound", () => {
        const before = skippedDaysOf("Pacific/Apia");
        expect(skippedDaysOf("Pacific/Apia")).toBe(before);

        for (let minutes = 0; minutes < 500; minutes += 1) {
            const hour = String(Math.floor(minutes / 60)).padStart(2, "0");
            const minute = String(minutes % 60).padStart(2, "0");
            skippedDaysOf(`+${hour}:${minute}`);
        }

        const after = skippedDaysOf("Pacific/Apia");
        expect(after).not.toBe(before);
        expect(after).toEqual(before);
    });
});

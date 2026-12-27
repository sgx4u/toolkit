import { expect, it } from "vitest";
import { assignGroupColours, GROUP_COLOURS } from "./assign-group-colours.js";

it("gives each group one colour, whatever the order, and starts again after the last", () => {
    expect([...assignGroupColours([["web", "api", "web"]])]).toEqual([
        ["api", GROUP_COLOURS[0]],
        ["web", GROUP_COLOURS[1]],
    ]);

    const groups = GROUP_COLOURS.map((_colour, index) => `g${index}`);
    const colours = assignGroupColours([[...groups, "z"]]);
    expect(new Set(colours.values()).size).toBe(GROUP_COLOURS.length);
    expect(colours.get("z")).toBe(GROUP_COLOURS[0]);
});

it("keeps two groups apart that meet in a layer, however many groups the map has", () => {
    const groups = Array.from({ length: 31 }, (_, index) =>
        String.fromCodePoint(97 + index),
    );
    const meeting = [groups[0] ?? "", groups[10] ?? "", groups[20] ?? ""];
    const colours = assignGroupColours([groups.slice(0, 10), meeting, groups]);
    const few = assignGroupColours([
        ...groups.map((group) => [group]),
        meeting,
    ]);

    expect(colours.size).toBe(31);
    expect(new Set(meeting.map((group) => few.get(group))).size).toBe(3);
});

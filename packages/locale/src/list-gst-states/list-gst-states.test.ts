import { describe, expect, it } from "vitest";
import { getGstStateCode } from "../get-gst-state-code/get-gst-state-code.js";
import { getSubdivisions } from "../get-subdivisions/get-subdivisions.js";
import { listGstStates } from "./list-gst-states.js";

describe("listGstStates", () => {
    it("spells each state as getSubdivisions does", () => {
        const names = listGstStates().map(({ name }) => name);

        expect(names.filter((name) => name !== "Other Territory")).toEqual(
            getSubdivisions("IN").map(({ name }) => name),
        );
    });

    it("lists each state once, in the order of the names", () => {
        const states = listGstStates();
        const names = states.map(({ name }) => name);

        expect(states).toHaveLength(37);
        expect(new Set(names).size).toBe(37);
        expect(names).toEqual(
            [...names].sort((first, second) =>
                first.localeCompare(second, "en"),
            ),
        );
        expect(states[0]).toEqual({ code: "35", name: "Andaman and Nicobar" });
    });

    it("has 26 and 97 and leaves out 25", () => {
        const codes = listGstStates().map(({ code }) => code);

        expect(codes).toContain("26");
        expect(codes).toContain("97");
        expect(codes).not.toContain("25");
    });

    it("gives codes that getGstStateCode finds by the name", () => {
        for (const { code, name } of listGstStates()) {
            expect(getGstStateCode(name)).toBe(code);
        }
    });

    it("gives new objects", () => {
        listGstStates()[0]!.name = "Changed";

        expect(listGstStates()[0]!.name).toBe("Andaman and Nicobar");
    });
});

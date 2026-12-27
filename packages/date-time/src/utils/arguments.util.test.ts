import { describe, expect, it } from "vitest";
import type { DateInputType } from "../types/date-input.type.js";
import { isArgumentsObject } from "./arguments.util.js";

type SampleArgumentsType = {
    date: DateInputType;
    timeZone?: string;
};

describe("isArgumentsObject", () => {
    it("treats a Date, a number, a string and an array as the bare form", () => {
        expect(isArgumentsObject(new Date("2026-05-01T00:00:00Z"))).toBe(false);
        expect(isArgumentsObject(0)).toBe(false);
        expect(isArgumentsObject("2026-05-01")).toBe(false);
        expect(isArgumentsObject([])).toBe(false);
        expect(isArgumentsObject(null)).toBe(false);
        expect(isArgumentsObject(undefined)).toBe(false);
    });

    it("treats a Date whose prototype is not this realm's Date as the bare form", () => {
        const date = new Date("2026-05-01T00:00:00Z");
        Object.setPrototypeOf(date, null);

        expect(isArgumentsObject(date)).toBe(false);
    });

    it("treats a non-null, non-array object that is not a Date as the object form", () => {
        const input: DateInputType | SampleArgumentsType = {
            date: "2026-05-01",
            timeZone: "UTC",
        };
        const { date, timeZone }: SampleArgumentsType = isArgumentsObject(input)
            ? input
            : { date: input };

        expect(date).toBe("2026-05-01");
        expect(timeZone).toBe("UTC");
        expect(isArgumentsObject({ date: 0 })).toBe(true);
    });

    it("narrows a union so the call site type-checks without a cast", () => {
        const read = (
            input: DateInputType | SampleArgumentsType,
        ): SampleArgumentsType =>
            isArgumentsObject(input) ? input : { date: input };

        expect(read(new Date("2026-05-01T00:00:00Z")).date).toBeInstanceOf(
            Date,
        );
        expect(read({ date: 1 }).date).toBe(1);
    });
});

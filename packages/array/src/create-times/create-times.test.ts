import { describe, expect, it } from "vitest";
import { createTimes } from "./create-times.js";

describe("createTimes", () => {
    it("returns the indexes", () => {
        expect(createTimes({ count: 4 })).toEqual([0, 1, 2, 3]);
    });

    it("returns an empty array when count is 0", () => {
        expect(createTimes({ count: 0 })).toEqual([]);
    });

    it("maps each index", () => {
        expect(
            createTimes({ count: 3, mapper: (index: number) => index * 2 }),
        ).toEqual([0, 2, 4]);
    });

    it("throws when count is not a non-negative integer", () => {
        expect(() => createTimes({} as never)).toThrow(TypeError);
        expect(() => createTimes(null as never)).toThrow(TypeError);
        expect(() => createTimes("text" as never)).toThrow(TypeError);
        expect(() => createTimes({ count: -1 })).toThrow(RangeError);
        expect(() => createTimes({ count: 1.5 })).toThrow(RangeError);
        expect(() => createTimes({ count: "2" as never })).toThrow(TypeError);
    });

    it("throws when mapper is present and is not a function", () => {
        expect(() => createTimes({ count: 2, mapper: "no" as never })).toThrow(
            'createTimes: expected "mapper" to be a function, but received "no".',
        );
    });

    it("throws before building more than 1,000,000 items", () => {
        expect(createTimes({ count: 1000 })).toHaveLength(1000);
        expect(() => createTimes({ count: 1e9 })).toThrow(
            new RangeError(
                'createTimes: expected "count" to be small enough to build at most 1000000 items, not 1000000000, but received 1000000000.',
            ),
        );
    });
});

describe("createTimes at the result limit", () => {
    it("builds exactly 1,000,000 values and throws at 1,000,001", () => {
        expect(createTimes({ count: 1_000_000 })).toHaveLength(1_000_000);
        expect(() => createTimes({ count: 1_000_001 })).toThrow(RangeError);
    });
});

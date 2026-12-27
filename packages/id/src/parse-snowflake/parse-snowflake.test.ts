import { describe, expect, it } from "vitest";
import { parseSnowflake } from "./parse-snowflake.js";

const epoch = 1420070400000;

describe("parseSnowflake", () => {
    it.each(["175928847299117063", 175928847299117063n])(
        "reads the Discord example from %s",
        (id) => {
            expect(parseSnowflake({ id, epoch })).toEqual({
                timestamp: new Date("2016-04-30T11:18:25.796Z"),
                workerId: 32,
                sequence: 7,
            });
        },
    );

    it.each([
        "",
        " 1",
        "-1",
        "0x10",
        "1.5",
        "18446744073709551616",
        "1".repeat(100_000),
        -1n,
    ])("gives undefined for %s", (id) => {
        expect(parseSnowflake({ id, epoch })).toBeUndefined();
    });

    it("reads the smallest and the largest id", () => {
        expect(parseSnowflake({ id: "0", epoch })).toEqual({
            timestamp: new Date(epoch),
            workerId: 0,
            sequence: 0,
        });
        expect(parseSnowflake({ id: 2n ** 64n - 1n, epoch })).toEqual({
            timestamp: new Date(epoch + 2 ** 42 - 1),
            workerId: 1023,
            sequence: 4095,
        });
    });

    it("gives undefined past the range of Date", () => {
        expect(
            parseSnowflake({
                id: 2n ** 64n - 1n,
                epoch: 8_640_000_000_000_000,
            }),
        ).toBeUndefined();
    });

    it("takes an epoch in the range of Date only", () => {
        const last = 8_640_000_000_000_000;

        for (const edge of [last, -last]) {
            expect(
                parseSnowflake({ id: "0", epoch: edge })?.timestamp.getTime(),
            ).toBe(edge);
        }
        for (const epoch of [last + 1, -last - 1]) {
            expect(() => parseSnowflake({ id: "0", epoch })).toThrow(
                RangeError,
            );
        }
    });

    it("refuses a bad epoch", () => {
        expect(() => parseSnowflake({ id: "1", epoch: Number.NaN })).toThrow(
            RangeError,
        );
    });
});

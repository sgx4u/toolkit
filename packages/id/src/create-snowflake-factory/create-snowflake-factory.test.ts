import { describe, expect, it } from "vitest";
import { parseSnowflake } from "../parse-snowflake/parse-snowflake.js";
import { createSnowflakeFactory } from "./create-snowflake-factory.js";

const epoch = 1420070400000;

describe("createSnowflakeFactory", () => {
    it("writes the time, worker and counter", () => {
        const createId = createSnowflakeFactory({
            workerId: 1023,
            epoch,
            now: () => epoch + 5,
        });
        createId();

        expect(parseSnowflake({ id: createId(), epoch })).toEqual({
            timestamp: new Date(epoch + 5),
            workerId: 1023,
            sequence: 1,
        });
    });

    it("keeps increasing past 4096 ids and when the clock steps back", () => {
        let time = epoch + 100;
        const createId = createSnowflakeFactory({
            workerId: 0,
            epoch,
            now: () => time,
        });
        const ids = Array.from({ length: 4097 }, () => createId());

        expect(parseSnowflake({ id: ids[4096]!, epoch })).toMatchObject({
            timestamp: new Date(epoch + 101),
            sequence: 0,
        });
        time = epoch;
        ids.push(createId());
        time = epoch + 200;
        ids.push(createId());
        expect(
            ids.every((id, index) => index === 0 || id > ids[index - 1]!),
        ).toBe(true);
    });

    it("fits a signed 64-bit column at the last millisecond", () => {
        const createId = createSnowflakeFactory({
            workerId: 1023,
            epoch: 0,
            now: () => 2 ** 41 - 1,
        });

        expect(createId() < 2n ** 63n).toBe(true);
    });

    it("works with the clock", () => {
        const createId = createSnowflakeFactory({ workerId: 1, epoch });

        expect(createId() < createId()).toBe(true);
    });

    it.each([-1, 1024, 1.5])("refuses worker %s", (workerId) => {
        expect(() => createSnowflakeFactory({ workerId, epoch })).toThrow(
            RangeError,
        );
    });

    it("takes an epoch in the range of Date only", () => {
        const last = 8_640_000_000_000_000;

        for (const epoch of [last, -last]) {
            const createId = createSnowflakeFactory({
                workerId: 0,
                epoch,
                now: () => epoch,
            });
            expect(createId()).toBe(0n);
        }
        for (const epoch of [last + 1, -last - 1]) {
            expect(() =>
                createSnowflakeFactory({ workerId: 0, epoch }),
            ).toThrow(RangeError);
        }
    });

    it("refuses a bad epoch or time", () => {
        expect(() =>
            createSnowflakeFactory({ workerId: 1, epoch: Number.NaN }),
        ).toThrow(RangeError);
        expect(
            createSnowflakeFactory({
                workerId: 1,
                epoch,
                now: () => epoch - 1,
            }),
        ).toThrow(RangeError);
    });

    it.each([2 ** 41, Number.NaN])("refuses the time %s", (time) => {
        const createId = createSnowflakeFactory({
            workerId: 0,
            epoch: 0,
            now: () => time,
        });

        expect(createId).toThrow(RangeError);
    });
});

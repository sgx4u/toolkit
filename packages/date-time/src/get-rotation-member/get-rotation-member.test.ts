import { describe, expect, it } from "vitest";
import { addDuration } from "../add-duration/add-duration.js";
import { getBillingPeriod } from "../get-billing-period/get-billing-period.js";
import { getRotationMember } from "./get-rotation-member.js";

describe("getRotationMember", () => {
    it("hands over in member order", () => {
        expect(
            getRotationMember({
                members: ["Ada", "Grace", "Alan"],
                start: "2026-01-05T09:00:00Z",
                every: { days: 1 },
                date: "2026-01-05T09:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({
            member: "Ada",
            index: 0,
            start: new Date("2026-01-05T09:00:00.000Z"),
            end: new Date("2026-01-06T09:00:00.000Z"),
        });
        expect(
            getRotationMember({
                members: ["Ada", "Grace", "Alan"],
                start: "2026-01-05T09:00:00Z",
                every: { days: 1 },
                date: "2026-01-07T10:00:00Z",
                timeZone: "UTC",
            })?.member,
        ).toBe("Alan");
    });

    it("matches getBillingPeriod for a far date", () => {
        const start = "2000-01-01T09:00:00Z";
        const date = "2026-03-01T00:00:00Z";
        const every = { weeks: 1 };
        const period = getBillingPeriod({
            anchor: start,
            date,
            every,
            timeZone: "UTC",
        });
        const members = ["Ada", "Grace", "Alan"];
        const rotation = getRotationMember({
            members,
            start,
            date,
            every,
            timeZone: "UTC",
        });

        expect(rotation?.index).toBe((period?.index as number) % 3);
        expect(rotation?.member).toBe(members[rotation?.index as number]);
        expect(rotation?.start.toISOString()).toBe(period?.start.toISOString());
        expect(rotation?.end.toISOString()).toBe(period?.end.toISOString());
    });

    it("keeps a 09:00 handover across a clock change", () => {
        const rotation = getRotationMember({
            members: ["Ada", "Grace"],
            start: "2024-03-09T14:00:00Z",
            every: { days: 1 },
            date: "2024-03-10T16:00:00Z",
            timeZone: "America/New_York",
        });

        expect(rotation?.start.toISOString()).toBe("2024-03-10T13:00:00.000Z");
        expect(rotation?.end.toISOString()).toBe("2024-03-11T13:00:00.000Z");
        expect(rotation?.member).toBe("Grace");
    });

    it("walks the same shifts as adding the duration", () => {
        const members = ["Ada", "Grace"];
        const start = "2026-01-31T08:30:00Z";
        const every = { months: 1 } as const;
        let cursor = start;
        for (let shift = 0; shift < 6; shift += 1) {
            const next = addDuration({
                date: start,
                duration: { months: shift + 1 },
                timeZone: "UTC",
            });
            const inside = new Date(Date.parse(cursor) + 3_600_000);
            const rotation = getRotationMember({
                members,
                start,
                every,
                date: inside,
                timeZone: "UTC",
            });
            expect(rotation?.index).toBe(shift % 2);
            expect(rotation?.start.toISOString()).toBe(
                new Date(cursor).toISOString(),
            );
            cursor = next?.toISOString() as string;
        }
    });

    it("uses the system zone when timeZone is omitted", () => {
        const rotation = getRotationMember({
            members: ["Ada", "Grace"],
            start: "2026-01-05T09:00:00Z",
            every: { hours: 24 },
            date: "2026-01-06T10:00:00Z",
        });
        expect(rotation?.member).toBe("Grace");
        expect(rotation?.index).toBe(1);
    });

    it("returns undefined before the start, with no members, or for a still step", () => {
        expect(
            getRotationMember({
                members: ["Ada"],
                start: "2026-01-05T09:00:00Z",
                every: { days: 1 },
                date: "2026-01-04T09:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getRotationMember({
                members: [],
                start: "2026-01-05T09:00:00Z",
                every: { days: 1 },
                date: "2026-01-05T09:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getRotationMember({
                members: ["Ada"],
                start: "2026-01-05T09:00:00Z",
                every: { days: 0 },
                date: "2026-01-05T09:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns a shift whose member is undefined", () => {
        expect(
            getRotationMember({
                members: ["Ada", undefined],
                start: "2026-01-05T09:00:00Z",
                every: { days: 1 },
                date: "2026-01-06T10:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({
            member: undefined,
            index: 1,
            start: new Date("2026-01-06T09:00:00.000Z"),
            end: new Date("2026-01-07T09:00:00.000Z"),
        });
    });
});

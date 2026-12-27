import { describe, expect, it } from "vitest";
import * as astronomyTopic from "./topics/astronomy.topic.js";

/**
 * Calls every export with an ordinary argument and with its awkward forms,
 * and checks that no call throws or changes its frozen input.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const date = "2026-11-26T12:00:00Z";

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    getMoonPhase: date,
    getNextMoonPhase: { date, phase: "full-moon" },
    getSunPosition: {
        date,
        location: Object.freeze({ latitude: 51.5, longitude: -0.12 }),
    },
    getSunTimesAtAltitude: {
        date,
        location: Object.freeze({ latitude: 51.5, longitude: -0.12 }),
        altitude: 6,
        timeZone: "UTC",
    },
    getSunTimes: {
        date,
        location: Object.freeze({ latitude: 51.5, longitude: -0.12 }),
        timeZone: "UTC",
    },
};

const awkwardDates = [
    new Date(Number.NaN),
    Number.NaN,
    "",
    "2024-02-30",
    8.64e15,
    -8.64e15,
    // Microseconds passed for milliseconds: a real date, far away.
    1.7e15,
    -6e14,
    8.64e15 + 1,
];

/** Awkward values for each field of an arguments object. */
const awkwardFields: Record<string, readonly unknown[]> = {
    date: awkwardDates,
    location: [
        { latitude: 90, longitude: 180 },
        { latitude: -90, longitude: -180 },
        { latitude: 91, longitude: 0 },
        { latitude: 0, longitude: 181 },
        { latitude: Number.NaN, longitude: 0 },
        { latitude: 0, longitude: Number.POSITIVE_INFINITY },
    ],
    altitude: [0, 90, -90, 91, Number.NaN, Number.POSITIVE_INFINITY],
    phase: [undefined],
    timeZone: ["", "Not/AZone", "Pacific/Apia", undefined],
};

const functionNames = Object.entries(astronomyTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s returns for every argument", (name) => {
        const call = (
            astronomyTopic as unknown as Record<
                string,
                (argument: unknown) => unknown
            >
        )[name]!;

        for (const argument of listArguments(ordinaryArguments[name])) {
            expect(() => call(argument)).not.toThrow();
        }
    });
});

/** Lists the ordinary argument and its awkward forms, all frozen. */
function listArguments(ordinary: unknown): unknown[] {
    if (typeof ordinary === "string") return [ordinary, ...awkwardDates];

    const variants = [ordinary as object];
    for (const [field, values] of Object.entries(awkwardFields)) {
        for (const value of values) {
            variants.push({ ...(ordinary as object), [field]: value });
        }
    }

    return variants.map((variant) => Object.freeze(variant));
}

import { describe, expect, it } from "vitest";
import {
    compareVersions,
    incrementVersion,
    satisfiesVersionRange,
} from "./index.js";

/**
 * Generated versions against a second, naive statement of the SemVer order and
 * of the npm bounds. The seed is fixed, so every run tests the same versions.
 */

/** Pre-releases from lowest to highest, ending with the release itself. */
const suffixes = [
    "-0",
    "-2",
    "-11",
    "-alpha",
    "-alpha.1",
    "-alpha.beta",
    "-beta",
    "-beta.2",
    "-beta.11",
    "-rc.1",
    "",
];

type SampleType = {
    text: string;
    numbers: number[];
    rank: number;
};

const random = createRandom(20261223);
const pairs = Array.from({ length: 5_000 }, () => {
    const first = createSample();

    return { first, second: createSample() };
});

describe("generated versions", () => {
    it("orders two versions as the reference does", () => {
        for (const { first, second } of pairs) {
            expect(
                compareVersions({ first: first.text, second: second.text }),
                `${first.text} and ${second.text}`,
            ).toBe(order(first, second));
        }
    });

    it.each(["=", ">", ">=", "<", "<=", "^", "~"])(
        "tests the range %s as the reference does",
        (operator) => {
            for (const { first, second } of pairs) {
                const range = `${operator}${second.text}`;

                expect(
                    satisfiesVersionRange({
                        version: first.text,
                        range,
                        includePrereleases: true,
                    }),
                    `${first.text} in ${range}`,
                ).toBe(isInReference(first, operator, second));
            }
        },
    );

    it.each(["major", "minor", "patch", "prerelease"] as const)(
        "makes a higher version for %s",
        (release) => {
            for (const { first } of pairs) {
                const next = incrementVersion({
                    version: first.text,
                    release,
                })!;

                expect(
                    compareVersions({ first: next, second: first.text }),
                    `${first.text} to ${next}`,
                ).toBe(1);
            }
        },
    );
});

/** A version with small numbers, so that equal parts are common. */
function createSample(): SampleType {
    const numbers = [random(3), random(3), random(3)];
    const rank = random(suffixes.length);

    return { text: `${numbers.join(".")}${suffixes[rank]}`, numbers, rank };
}

/** The order of two samples: the numbers in turn, then the pre-release. */
function order(first: SampleType, second: SampleType): number {
    const differences = [
        ...first.numbers.map((value, index) => value - second.numbers[index]!),
        first.rank - second.rank,
    ];

    return Math.sign(differences.find((value) => value !== 0) ?? 0);
}

/** Whether `version` keeps the bound `operator` sets on `bound`. */
function isInReference(
    version: SampleType,
    operator: string,
    bound: SampleType,
): boolean {
    const result = order(version, bound);
    if (operator === "=") return result === 0;
    if (operator === ">") return result > 0;
    if (operator === ">=") return result >= 0;
    if (operator === "<") return result < 0;
    if (operator === "<=") return result <= 0;

    // `^` keeps the first part that is not 0, `~` keeps the minor part.
    const changed = bound.numbers.findIndex((value) => value !== 0);
    const kept = operator === "~" ? 1 : changed === -1 ? 2 : changed;

    return (
        result >= 0 &&
        bound.numbers
            .slice(0, kept + 1)
            .every((value, index) => value === version.numbers[index])
    );
}

/** A linear congruential generator of whole numbers below `limit`. */
function createRandom(seed: number): (limit: number) => number {
    let state = seed;

    return (limit) => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

        return Math.floor((state / 2 ** 32) * limit);
    };
}

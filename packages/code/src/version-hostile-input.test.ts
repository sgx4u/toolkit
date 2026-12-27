import { describe, expect, it } from "vitest";
import {
    compareVersions,
    extractVersion,
    findLatestVersion,
    getVersionDifference,
    incrementVersion,
    parseVersion,
    satisfiesVersionRange,
} from "./index.js";

const long = [
    "1".repeat(100_000),
    "1.".repeat(50_000),
    `1.2.3-${"a".repeat(100_000)}!`,
    `1.2.3-${"a.".repeat(50_000)}`,
    `1.2.3+${"-".repeat(100_000)}!`,
    `${" ".repeat(100_000)}x`,
    `>${" ".repeat(100_000)}1`,
    "1 ".repeat(50_000),
    ">=".repeat(50_000),
    "1||".repeat(33_000),
    `x${".x".repeat(50_000)}`,
    `${"v=".repeat(50_000)}1`,
];

/** Calls every export with `text` as each text it takes. */
function callAll(text: string): void {
    parseVersion(text);
    extractVersion({ text, includePrerelease: true });
    compareVersions({ first: text, second: text });
    getVersionDifference({ first: text, second: text });
    incrementVersion({ version: text, release: "prerelease" });
    findLatestVersion({ versions: [text] });
    for (const call of [
        () => satisfiesVersionRange({ version: text, range: text }),
        () => satisfiesVersionRange({ version: "1.0.0", range: text }),
        () =>
            incrementVersion({
                version: "1.0.0",
                release: "minor",
                prereleaseName: text,
            }),
    ]) {
        try {
            call();
        } catch (error) {
            expect(error).toBeInstanceOf(RangeError);
        }
    }
}

describe("hostile input", () => {
    it.each(long.map((text) => ({ text, start: text.slice(0, 12) })))(
        "finishes 100,000 characters starting with $start",
        ({ text }) => {
            const started = Date.now();
            callAll(text);
            expect(Date.now() - started).toBeLessThan(3000);
        },
    );
});

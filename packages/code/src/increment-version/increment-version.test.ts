import { describe, expect, it } from "vitest";
import { incrementVersion } from "./increment-version.js";

describe("incrementVersion", () => {
    it.each([
        { version: "1.2.3", release: "major", expected: "2.0.0" },
        { version: "1.2.3", release: "minor", expected: "1.3.0" },
        { version: "v1.2.3+b", release: "patch", expected: "1.2.4" },
        { version: "2.0.0-rc.1", release: "major", expected: "2.0.0" },
        { version: "2.1.0-rc.1", release: "major", expected: "3.0.0" },
        { version: "1.3.0-beta.1", release: "minor", expected: "1.3.0" },
        { version: "1.3.1-beta.1", release: "minor", expected: "1.4.0" },
        { version: "1.3.0-beta.1", release: "patch", expected: "1.3.0" },
        {
            version: "1.2.3",
            release: "major",
            prereleaseName: "rc",
            expected: "2.0.0-rc.0",
        },
        {
            version: "1.2.3",
            release: "patch",
            prereleaseName: "beta",
            expected: "1.2.4-beta.0",
        },
        {
            version: "2.0.0-beta.1",
            release: "major",
            prereleaseName: "beta",
            expected: "3.0.0-beta.0",
        },
        { version: "1.2.3", release: "prerelease", expected: "1.2.4-0" },
        {
            version: "1.2.3",
            release: "prerelease",
            prereleaseName: "beta",
            expected: "1.2.4-beta.0",
        },
        {
            version: "1.2.3-beta",
            release: "prerelease",
            expected: "1.2.3-beta.0",
        },
        {
            version: "1.2.3-beta.4.x",
            release: "prerelease",
            expected: "1.2.3-beta.5.x",
        },
        {
            version: "1.2.3-beta",
            release: "prerelease",
            prereleaseName: "beta",
            expected: "1.2.3-beta.0",
        },
        {
            version: "1.2.3-beta.x.3",
            release: "prerelease",
            prereleaseName: "beta",
            expected: "1.2.3-beta.0",
        },
        {
            version: "1.2.3-alpha.3",
            release: "prerelease",
            prereleaseName: "beta",
            expected: "1.2.3-beta.0",
        },
        {
            version: "1.2.3-rc.1",
            release: "prerelease",
            prereleaseName: "beta",
            expected: "1.2.3-beta.0",
        },
        {
            version: "1.2.3-beta.x.3",
            release: "prerelease",
            prereleaseName: "beta.x",
            expected: "1.2.3-beta.x.4",
        },
        {
            version: "1.2.3-beta.-1",
            release: "prerelease",
            prereleaseName: "beta",
            expected: "1.2.3-beta.0",
        },
        {
            version: "1.2.3",
            release: "minor",
            prereleaseName: "beta",
            expected: "1.3.0-beta.0",
        },
        {
            version: "1.3.0-beta.0",
            release: "prerelease",
            expected: "1.3.0-beta.1",
        },
    ] as const)(
        "$version, $release, $prereleaseName gives $expected",
        ({ expected, ...arguments_ }) => {
            expect(incrementVersion(arguments_)).toBe(expected);
        },
    );

    it.each(["1.2", "1.2.3.4", "latest", " 1.2.3"])(
        "gives undefined for %j",
        (version) => {
            expect(
                incrementVersion({ version, release: "patch" }),
            ).toBeUndefined();
        },
    );

    it("gives undefined when a number would leave the safe range", () => {
        const version = `1.0.${Number.MAX_SAFE_INTEGER}`;

        expect(incrementVersion({ version, release: "patch" })).toBeUndefined();
    });

    it.each(["", "beta!", "beta..1", "01"])(
        "throws for the prerelease name %j",
        (prereleaseName) => {
            expect(() =>
                incrementVersion({
                    version: "1.0.0",
                    release: "minor",
                    prereleaseName,
                }),
            ).toThrow(
                new RangeError(
                    `incrementVersion: prereleaseName must be pre-release identifiers such as "beta", received ${JSON.stringify(prereleaseName)}`,
                ),
            );
        },
    );

    it.each(["premajor", "Minor", "patch ", "", "toString", undefined])(
        "throws for the release %j",
        (release) => {
            expect(() =>
                incrementVersion({
                    version: "1.2.3",
                    release: release as never,
                }),
            ).toThrow(
                new RangeError(
                    `incrementVersion: release must be "major", "minor", "patch" or "prerelease", received ${JSON.stringify(release)}`,
                ),
            );
        },
    );
});

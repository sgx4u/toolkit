import { describe, expect, it } from "vitest";
import { definePackageVitestConfig } from "../index.js";

describe("definePackageVitestConfig", () => {
    it("uses the Node environment and the source test glob", () => {
        const config = definePackageVitestConfig();
        expect(config.test?.environment).toBe("node");
        expect(config.test?.include).toEqual(["src/**/*.test.ts"]);
    });

    it("lets a caller test field replace one default", () => {
        const config = definePackageVitestConfig({
            test: {
                include: ["other.test.ts"],
            },
        });
        expect(config.test?.environment).toBe("node");
        expect(config.test?.include).toEqual(["other.test.ts"]);
    });

    it("copies top-level fields and can override the environment", () => {
        const config = definePackageVitestConfig({
            logLevel: "silent",
            test: {
                environment: "happy-dom",
            },
        });
        expect(config.logLevel).toBe("silent");
        expect(config.test?.environment).toBe("happy-dom");
        expect(config.test?.include).toEqual(["src/**/*.test.ts"]);
    });

    it("replaces a preset test field when it is set to undefined", () => {
        const config = definePackageVitestConfig({
            test: {
                environment: undefined,
            },
        } as Parameters<typeof definePackageVitestConfig>[0]);
        expect(config.test?.environment).toBeUndefined();
        expect(config.test?.include).toEqual(["src/**/*.test.ts"]);
    });

    it("returns its own include array on every call", () => {
        const first = definePackageVitestConfig();
        first.test?.include?.push("extra.test.ts");

        expect(definePackageVitestConfig().test?.include).toEqual([
            "src/**/*.test.ts",
        ]);
    });

    it("does not change the options object", () => {
        const options = {
            logLevel: "silent" as const,
            test: { include: ["other.test.ts"] },
        };
        definePackageVitestConfig(options);
        expect(options).toEqual({
            logLevel: "silent",
            test: { include: ["other.test.ts"] },
        });
    });

    it("rejects a function, promise, array, null, or primitive", () => {
        const rejectedValues: unknown[] = [
            () => ({}),
            Promise.resolve({}),
            [],
            null,
            "node",
            42,
            true,
        ];
        for (const options of rejectedValues) {
            expect(() =>
                definePackageVitestConfig(
                    options as Parameters<typeof definePackageVitestConfig>[0],
                ),
            ).toThrow(TypeError);
            expect(() =>
                definePackageVitestConfig(
                    options as Parameters<typeof definePackageVitestConfig>[0],
                ),
            ).toThrow(
                `options must be a Vitest config object. Received ${Object.prototype.toString.call(options)}.`,
            );
        }
    });
});

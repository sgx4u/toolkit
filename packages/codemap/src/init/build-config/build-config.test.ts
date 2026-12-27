import { expect, it } from "vitest";
import { buildConfig } from "./build-config.js";

it("writes every key of the config, with the defaults", () => {
    const config = buildConfig({
        packages: [{ id: "pkg:web", name: "web", path: "." }],
        root: "../..",
    });
    expect(config).toMatchObject({
        $schema: "https://unpkg.com/@sgx4u/codemap/schema/config.json",
        root: "../..",
        include: ["src/**/*.ts", "src/**/*.tsx", "app/**/*.ts", "app/**/*.tsx"],
        staleness: { facts: "error", body: "warning" },
        layout: { maxNodesPerLayer: 300 },
    });
    expect(Object.keys(config)).toEqual(
        expect.arrayContaining(["exclude", "out", "require", "prose"]),
    );
});

import { describe, expect, it } from "vitest";
import { createCliProject, runCommand } from "../../../test/cli-project.js";

const sources = {
    "src/price.ts":
        "export function withTax(price: number): number {\n    return price * 1.2;\n}\n",
    "src/cart.ts": [
        'import { withTax } from "./price";',
        "export function total(): number { return withTax(1); }",
        "",
    ].join("\n"),
    "src/page.ts": [
        'import { total } from "./cart";',
        "export function render(): number { return total(); }",
        "",
    ].join("\n"),
};

describe("codemap impact", () => {
    it("lists what depends on a node, with the distance", async () => {
        const project = await createCliProject(sources);

        expect(
            await runCommand(project, ["impact", "src/price.ts#withTax"]),
        ).toEqual({
            exitCode: 0,
            stderr: "",
            stdout: [
                "codemap impact: 2 dependents of src/price.ts#withTax.",
                "    1  src/cart.ts#total (function, src/cart.ts:2, calls src/price.ts#withTax)",
                "    2  src/page.ts#render (function, src/page.ts:2, calls src/cart.ts#total)",
                "",
            ].join("\n"),
        });
    });

    it("takes several files and prints JSON with --json", async () => {
        const project = await createCliProject(sources);

        const result = await runCommand(project, [
            "impact",
            "src/cart.ts",
            "src/page.ts",
            "--json",
        ]);

        expect(JSON.parse(result.stdout)).toEqual({
            targets: ["src/cart.ts", "src/page.ts"],
            dependents: [],
        });
    });

    it("exits 2 with no name or an unknown one", async () => {
        const project = await createCliProject(sources);

        const none = await runCommand(project, ["impact"]);
        const unknown = await runCommand(project, ["impact", "src/prize.ts"]);

        expect(none.exitCode).toBe(2);
        expect(none.stderr).toContain("at least one id or file path.");
        expect(unknown.exitCode).toBe(2);
        expect(unknown.stderr).toContain(
            'codemap impact: unknown name "src/prize.ts". The closest ids: src/price.ts, ',
        );
    });
});

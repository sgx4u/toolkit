import path from "node:path";
import { describe, expect, it } from "vitest";
import { createCliProject } from "../../../test/cli-project.js";
import { openQuery } from "./open-query.js";

/** Runs `openQuery` in a project of one function. */
async function open(
    argv: readonly string[],
): Promise<{ query: Awaited<ReturnType<typeof openQuery>>; stderr: string }> {
    const project = await createCliProject({
        "src/price.ts": "export function withTax(): void {}\n",
    });
    let stderr = "";
    const query = await openQuery("impact", {
        argv: [...argv],
        stdout: { write: () => true },
        stderr: { write: (text: string) => (stderr += text) },
        cwd: project,
        env: {},
        configPath: path.join(project, "docs/graph/codemap.config.json"),
        isConfigPathGiven: false,
    });
    return { query, stderr };
}

describe("openQuery", () => {
    it("gives the named ids once each, and whether --json is given", async () => {
        const { query } = await open([
            "src/price.ts",
            "--json",
            "./src/price.ts",
        ]);

        expect(query?.targets).toEqual(["src/price.ts"]);
        expect(query?.isJson).toBe(true);
    });

    it("writes an unknown name without its control characters", async () => {
        const { query, stderr } = await open(["a\u001b[31m"]);

        expect(query).toBeUndefined();
        expect(stderr).toContain('unknown name "a\\u001b[31m".');
    });
});

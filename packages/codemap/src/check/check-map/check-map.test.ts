import path from "node:path";
import { expect, it } from "vitest";
import { writeFiles } from "../../../test/cli-project.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { loadConfig } from "../../config/load-config/load-config.js";
import { checkMap } from "./check-map.js";

it("reports a project that was never mapped", async () => {
    const root = await createTemporaryDirectory();
    await writeFiles(root, {
        "tsconfig.json": JSON.stringify({ include: ["src"] }),
        "src/price.ts": "export const price = 1;\n",
        "codemap.config.json": JSON.stringify({
            schema: 1,
            root: ".",
            tsconfig: "tsconfig.json",
            packages: [{ id: "pkg:demo", name: "demo", path: "." }],
            include: ["src/**/*.ts"],
            exclude: [],
            out: { facts: "facts", notes: "notes", view: "view" },
        }),
    });
    const config = await loadConfig({
        configPath: path.join(root, "codemap.config.json"),
    });
    const findings = await checkMap({ config, strict: false });

    expect(findings.map((finding) => finding.kind)).toContain("drift");
}, 20_000);

/**
 * Writes `schema/config.json` from the Zod config schema.
 *
 * Runs after tsdown in `pnpm build`. The schema module imports only `zod`,
 * so Node loads the TypeScript source directly with its type stripping. The
 * written file is committed, and a test fails when it no longer matches the
 * schema, so a stale copy fails CI.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { format, resolveConfig } from "prettier";
import { configJsonSchemaText } from "../src/config/config-schema/config-schema.ts";

const schemaFile = fileURLToPath(
    new URL("../schema/config.json", import.meta.url),
);
mkdirSync(fileURLToPath(new URL("../schema/", import.meta.url)), {
    recursive: true,
});
// Formatted as the repository's Prettier check expects it.
writeFileSync(
    schemaFile,
    await format(configJsonSchemaText(), {
        ...(await resolveConfig(schemaFile)),
        filepath: schemaFile,
    }),
);
console.log("Wrote schema/config.json");

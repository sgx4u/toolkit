import { configSchema } from "../../config/config-schema/config-schema.js";
import type { ConfigFileOutputType } from "../../config/config-schema/config-schema.type.js";

/**
 * Builds a new config file with every key written out, so a reader sees what
 * there is to change.
 */
export function buildConfig(options: {
    packages: ConfigFileOutputType["packages"];
    root: string;
    extraFolders?: readonly string[] | undefined;
}): ConfigFileOutputType {
    return configSchema.parse({
        $schema: "https://unpkg.com/@sgx4u/codemap/schema/config.json",
        schema: 1,
        root: options.root,
        tsconfig: "tsconfig.json",
        packages: options.packages,
        include: ["src", "app", ...(options.extraFolders ?? [])].flatMap(
            (folder) => [`${folder}/**/*.ts`, `${folder}/**/*.tsx`],
        ),
        exclude: [
            "**/*.test.ts",
            "**/*.test.tsx",
            "**/*.spec.ts",
            "**/*.spec.tsx",
            "**/*.stories.tsx",
            "**/generated/**",
        ],
        out: { facts: "facts", notes: "notes", view: "view" },
    });
}

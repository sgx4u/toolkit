import { defineRootConfig } from "@sgx4u/eslint-config";

export default [
    ...defineRootConfig({
        rootDir: import.meta.dirname,
    }),
    // Local reference copies, gitignored and never linted.
    { ignores: ["temp/**"] },
    {
        files: ["scripts/pnpm-process.mjs"],
        rules: {
            // pnpm sets npm_execpath for the scripts it runs. It is not a
            // turbo task input, so it stays out of globalPassThroughEnv.
            "turbo/no-undeclared-env-vars": [
                "error",
                {
                    allowList: ["^npm_execpath$"],
                },
            ],
        },
    },
];

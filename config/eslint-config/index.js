import { builtinModules } from "node:module";
import path from "node:path";
import eslint from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier";
import turboPlugin from "eslint-plugin-turbo";
import globals from "globals";
import tseslint from "typescript-eslint";

const sourceExtensions = "{ts,tsx,mts,cts,js,mjs,cjs}";

const deepImportBan = {
    regex: "^@sgx4u/[^/]+/(?:src|dist)(?:/.+)?$",
    message:
        "Import @sgx4u packages through their exports map. Deep imports into src/ or dist/ are not supported.",
};

const nodeBuiltinNames = builtinModules.filter(
    (name) => !name.startsWith("node:"),
);

const nodeBuiltinBan = {
    regex: `^(?:node:.+|${nodeBuiltinNames.join("|")})$`,
    message:
        "Universal packages may use web-standard APIs only. Node built-ins are not allowed.",
};

/**
 * Returns the flat ESLint config for one package.
 *
 * `nodeFiles` lists the files of a universal package that only its `./node`
 * entry loads. They get the rules of a Node package.
 *
 * @param {import("./types.d.ts").PackageLintOptionsType} options
 * @returns {import("typescript-eslint").ConfigArray}
 * @example
 * definePackageConfig({ runtime: "universal", rootDir: import.meta.dirname })
 */
export function definePackageConfig({ runtime, rootDir, nodeFiles = [] }) {
    return applyTsconfigRootDir(
        tseslint.config(
            { ignores: ["dist/**", "coverage/**", "node_modules/**"] },
            eslint.configs.recommended,
            tseslint.configs.recommended,
            {
                languageOptions: {
                    globals:
                        runtime === "universal"
                            ? globals["shared-node-browser"]
                            : globals.node,
                },
                plugins: { turbo: turboPlugin },
                rules: {
                    "turbo/no-undeclared-env-vars": "error",
                    "@typescript-eslint/no-unused-vars": [
                        "error",
                        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
                    ],
                },
            },
            {
                files: ["**/*.{ts,tsx,mts,cts}"],
                rules: {
                    "@typescript-eslint/consistent-type-definitions": [
                        "error",
                        "type",
                    ],
                },
            },
            {
                files: [`src/**/*.${sourceExtensions}`],
                rules: {
                    "no-restricted-imports": importBans(runtime),
                    // no-restricted-imports does not see `import()`.
                    ...(runtime === "universal" && {
                        "no-restricted-syntax": [
                            "error",
                            {
                                // A selector regex is closed by "/", so names such as fs/promises are escaped.
                                selector: `ImportExpression[source.value=/${nodeBuiltinBan.regex.replaceAll("/", "\\/")}/]`,
                                message: nodeBuiltinBan.message,
                            },
                        ],
                    }),
                },
            },
            nodeFiles.length === 0
                ? []
                : {
                      files: nodeFiles,
                      languageOptions: { globals: globals.node },
                      rules: {
                          "no-restricted-imports": importBans("node"),
                          "no-restricted-syntax": "off",
                      },
                  },
            {
                files: [
                    `*.${sourceExtensions}`,
                    `scripts/**/*.${sourceExtensions}`,
                    `turbo/**/*.${sourceExtensions}`,
                ],
                ignores: ["src/**"],
                rules: { "no-restricted-imports": importBans("node") },
            },
            eslintConfigPrettier,
        ),
        path.resolve(rootDir),
    );
}

/**
 * Returns the flat ESLint config for the repository root. Each package under
 * `packages` and `config` lints itself.
 *
 * @param {import("./types.d.ts").RootLintOptionsType} options
 * @returns {import("typescript-eslint").ConfigArray}
 * @example
 * defineRootConfig({ rootDir: import.meta.dirname })
 */
export function defineRootConfig({ rootDir }) {
    return [
        ...definePackageConfig({ runtime: "node", rootDir }),
        { ignores: ["packages/**", "config/**"] },
    ];
}

/**
 * Builds the `no-restricted-imports` rule: deep imports are banned for every
 * runtime, Node built-ins also for `universal`.
 *
 * @param {import("./types.d.ts").PackageRuntimeType} runtime
 * @returns {import("eslint").Linter.RuleEntry}
 */
function importBans(runtime) {
    return [
        "error",
        {
            patterns:
                runtime === "universal"
                    ? [deepImportBan, nodeBuiltinBan]
                    : [deepImportBan],
        },
    ];
}

/**
 * typescript-eslint needs `tsconfigRootDir` once several configs are loaded in
 * one process. It goes on every object with `languageOptions` (the base object
 * enables the parser) and on a final object, so every file receives it.
 *
 * @param {import("typescript-eslint").ConfigArray} configs
 * @param {string} rootDirectory
 * @returns {import("typescript-eslint").ConfigArray}
 */
function applyTsconfigRootDir(configs, rootDirectory) {
    const withRootDirectory = configs.map((config) =>
        config.languageOptions == null
            ? config
            : {
                  ...config,
                  languageOptions: {
                      ...config.languageOptions,
                      parserOptions: {
                          ...config.languageOptions.parserOptions,
                          tsconfigRootDir: rootDirectory,
                      },
                  },
              },
    );

    return [
        ...withRootDirectory,
        {
            languageOptions: {
                parserOptions: { tsconfigRootDir: rootDirectory },
            },
        },
    ];
}

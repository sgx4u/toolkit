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

const blockStatementTypes = new Set([
    "IfStatement",
    "ForStatement",
    "ForOfStatement",
    "ForInStatement",
    "WhileStatement",
    "DoWhileStatement",
    "SwitchStatement",
    "TryStatement",
]);

/** Layout rules of this repository that no published plugin has. */
const layoutPlugin = {
    rules: {
        "blank-lines": createBlankLinesRule(),
        "separate-type-import": createSeparateTypeImportRule(),
    },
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
                plugins: { turbo: turboPlugin, layout: layoutPlugin },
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
                    "@typescript-eslint/array-type": "error",
                    "layout/separate-type-import": "error",
                },
            },
            {
                files: [`src/**/*.${sourceExtensions}`],
                ignores: ["**/*.test.*"],
                rules: { "layout/blank-lines": "error" },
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

/**
 * Builds the rule for the blank lines inside a function: one before the
 * `return` that ends a block-bodied function of several statements, and one
 * after an `if`, a loop, a `try` or a `switch` of several lines. Statements of
 * the same kind, such as a run of `if`s, may follow each other directly.
 *
 * @returns {import("eslint").Rule.RuleModule}
 */
function createBlankLinesRule() {
    return {
        meta: {
            type: "layout",
            fixable: "whitespace",
            messages: { missing: "Put a blank line before this statement." },
            schema: [],
        },
        create: (context) => ({
            BlockStatement({ body, parent }) {
                for (const [index, node] of body.entries()) {
                    const previous = body[index - 1];
                    if (previous === undefined) continue;

                    const isLastReturn =
                        node.type === "ReturnStatement" &&
                        index === body.length - 1 &&
                        parent.type.includes("Function");
                    const { start, end } = context.sourceCode.getLoc(previous);
                    const isAfterBlock =
                        blockStatementTypes.has(previous.type) &&
                        previous.type !== node.type &&
                        start.line !== end.line;
                    if (isLastReturn || isAfterBlock) {
                        reportMissingBlankLine(context, previous, node);
                    }
                }
            },
        }),
    };
}

/**
 * Reports `node` when no blank line parts it from the statement before it. A
 * comment above `node` belongs to `node`, and one that ends the last line of
 * the statement before belongs to that one.
 *
 * @param {import("eslint").Rule.RuleContext} context
 * @param {import("eslint").SourceCode["ast"]["body"][number]} previous
 * @param {import("eslint").SourceCode["ast"]["body"][number]} node
 */
function reportMissingBlankLine(context, previous, node) {
    const { sourceCode } = context;
    const { line } = sourceCode.getLoc(previous).end;
    if (sourceCode.lines[line]?.trim() === "") return;
    if (sourceCode.getLoc(node).start.line === line) return;

    const lineEnd = sourceCode.getIndexFromLoc({ line: line + 1, column: 0 });
    context.report({
        node,
        messageId: "missing",
        fix: (fixer) => fixer.insertTextBeforeRange([lineEnd, lineEnd], "\n"),
    });
}

/**
 * Builds the rule that keeps types out of a value import, so that
 * `import type` holds all of them.
 *
 * @returns {import("eslint").Rule.RuleModule}
 */
function createSeparateTypeImportRule() {
    return {
        meta: {
            type: "layout",
            messages: { inline: "Import types with a separate `import type`." },
            schema: [],
        },
        create: (context) => ({
            'ImportSpecifier[importKind="type"]': (
                /** @type {import("eslint").Rule.Node} */ node,
            ) => {
                context.report({ node, messageId: "inline" });
            },
        }),
    };
}

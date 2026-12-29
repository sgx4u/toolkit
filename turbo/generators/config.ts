/**
 * Plop generator for a new `@sgx4u` package.
 *
 * Run it with `pnpm exec turbo gen package`. The prompts ask for a kebab-case
 * name, a package kind, a runtime and a GitHub handle, so a script can answer
 * all four in order:
 * `pnpm exec turbo gen package --args <name> <kind> <runtime> <owner>`.
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { PlopTypes } from "@turbo/gen";

/** Runtime a generated package lints and typechecks as. */
type RuntimeName = "universal" | "node";

/** Answers the prompts collect, plus the fields the actions derive. */
type PackageAnswers = {
    /** Kebab-case name, without the `@sgx4u/` scope. */
    packageName: string;
    /** `"config"` for a private preset, `"regular"` for a published library. */
    packageKind: "config" | "regular";
    /** A config preset is always `"node"`; the chosen runtime is ignored. */
    runtimeName: RuntimeName;
    /** GitHub handle without `@`, used in the README owner line. */
    ownerHandle: string;
    /** Repository-relative folder: `config/<name>` or `packages/<name>`. */
    packageDirectory: string;
    /** JSON text the tsconfig template inserts as `extends`. */
    tsconfigExtends: string;
};

/**
 * Prompt validator for the package name, typed without the `@sgx4u/` scope.
 *
 * @returns `true` when the name can be used, or the message Plop shows.
 */
function assertPackageName(value: string): true | string {
    if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(value)) {
        return "Use lowercase kebab-case, starting with a letter.";
    }
    // @sgx4u/toolkit-root is the root workspace package.
    if (value === "toolkit-root") {
        return "toolkit-root is the name of the root workspace package.";
    }

    return true;
}

/**
 * JSON text for a generated package's `tsconfig.json` `extends` field.
 *
 * A config preset extends the node preset. A universal library extends the
 * library preset. A node library extends the library preset, then the node
 * preset. The template inserts the result raw. `runtimeName` is ignored for a
 * config preset.
 *
 * @returns A JSON string literal, or a JSON array of two string literals.
 */
export function tsconfigExtendsFor(
    packageKind: PackageAnswers["packageKind"],
    runtimeName: RuntimeName,
): string {
    if (packageKind === "config") {
        return JSON.stringify("@sgx4u/tsconfig/node.json");
    }
    if (runtimeName === "universal") {
        return JSON.stringify("@sgx4u/tsconfig/library.json");
    }

    return JSON.stringify([
        "@sgx4u/tsconfig/library.json",
        "@sgx4u/tsconfig/node.json",
    ]);
}

/**
 * Fills the derived answers in place, so the templates can read them, and
 * fails when a package with that name already exists.
 *
 * @returns The message Plop prints for this step.
 * @throws {Error} When `config/<name>` or `packages/<name>` already exists.
 */
function prepareAnswers(answers: PackageAnswers): string {
    const root = process.cwd();
    for (const folder of ["config", "packages"]) {
        const existing = path.join(root, folder, answers.packageName);
        if (existsSync(existing)) {
            throw new Error(`Package already exists: ${existing}`);
        }
    }

    if (answers.packageKind === "config") {
        answers.runtimeName = "node";
    }
    answers.packageDirectory = `${answers.packageKind === "config" ? "config" : "packages"}/${answers.packageName}`;
    answers.tsconfigExtends = tsconfigExtendsFor(
        answers.packageKind,
        answers.runtimeName,
    );

    return "Package name is available";
}

/**
 * Adds a new library to the dependencies of `@sgx4u/toolkit`, which installs
 * every library. A config preset is not published, so it is left out.
 *
 * @returns The message Plop prints for this step.
 */
function addToToolkit(answers: PackageAnswers): string {
    if (answers.packageKind === "config") {
        return "A config package is not part of @sgx4u/toolkit";
    }
    const manifestPath = path.join(
        process.cwd(),
        "packages/toolkit/package.json",
    );
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
        dependencies: Record<string, string>;
    };
    manifest.dependencies = Object.fromEntries(
        Object.entries({
            ...manifest.dependencies,
            [`@sgx4u/${answers.packageName}`]: "workspace:^",
        }).sort(([first], [second]) => (first < second ? -1 : 1)),
    );
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 4)}\n`);

    return "Added the library to @sgx4u/toolkit; list it in its README";
}

/**
 * Formats the generated Markdown with Prettier. A table's column widths
 * depend on the length of the package name, so a template cannot be formatted
 * in advance. Prettier runs as a child process because the generator loader
 * cannot import it.
 *
 * @returns The message Plop prints for this step.
 */
function formatMarkdown(answers: PackageAnswers): string {
    const root = process.cwd();
    execFileSync(
        process.execPath,
        [
            path.join(root, "node_modules/prettier/bin/prettier.cjs"),
            "--write",
            `${answers.packageDirectory}/**/*.md`,
        ],
        { cwd: root },
    );

    return "Formatted the Markdown files";
}

/**
 * Registers the `package` generator on the Plop instance Turbo provides.
 *
 * A config preset is written under `config/<name>`, is named `@sgx4u/<name>`
 * and has no size budget. A library is written under `packages/<name>` with
 * `size-limit.config.js` and is named `@sgx4u/<name>`.
 */
export default function generator(plop: PlopTypes.NodePlopAPI): void {
    // Templates branch on packageKind and runtimeName with `{{#if (eq ...)}}`.
    plop.setHelper("eq", (left: unknown, right: unknown) => left === right);

    plop.setGenerator("package", {
        description:
            "Create an @sgx4u package under packages/ or private tooling under config/",
        prompts: [
            {
                type: "input",
                name: "packageName",
                message: "Package name (kebab-case, without the @sgx4u scope)",
                validate: assertPackageName,
            },
            {
                type: "list",
                name: "packageKind",
                message: "Package kind",
                choices: [
                    {
                        name: "Config package (config/<name>, private, not published)",
                        value: "config",
                    },
                    {
                        name: "Regular package (packages/<name>)",
                        value: "regular",
                    },
                ],
            },
            {
                type: "list",
                name: "runtimeName",
                // Always asked, so every answer can be passed on the command
                // line. A config preset ignores it and uses node.
                message: "Runtime (a config package always uses node)",
                choices: ["universal", "node"],
            },
            {
                type: "input",
                name: "ownerHandle",
                message: "GitHub owner handle, without @",
                default: "sgx4u",
                validate: (value: string) =>
                    /^[A-Za-z0-9-]+$/.test(value) ||
                    "Use a GitHub handle without @.",
            },
        ],
        actions: [
            (answers) => prepareAnswers(answers as PackageAnswers),
            {
                type: "addMany",
                destination: "{{ turbo.paths.root }}/{{ packageDirectory }}",
                base: "templates/package",
                templateFiles: "templates/package/**",
                globOptions: { dot: true },
            },
            {
                type: "add",
                path: "{{ turbo.paths.root }}/{{ packageDirectory }}/size-limit.config.js",
                templateFile: "templates/library/size-limit.config.js.hbs",
                skip: (answers: unknown) =>
                    (answers as PackageAnswers).packageKind === "config"
                        ? "Config packages are private tooling and have no size budget."
                        : false,
            },
            (answers) => addToToolkit(answers as PackageAnswers),
            (answers) => formatMarkdown(answers as PackageAnswers),
        ],
    });
}

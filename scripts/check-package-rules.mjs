/**
 * Checks the written rules that a script can check, for every package.
 *
 * `pnpm check` runs `node scripts/check-package-rules.mjs`, and
 * `pnpm verify:package` reports the same findings per checklist item. The
 * rules are layout, names, types, docs rows and the place of the size budget.
 * They are written in `CONTRIBUTING.md`.
 *
 * `scripts/verify-baseline.json` lists the findings that existed when the
 * check was added. A finding outside the baseline fails. So does a baseline
 * entry that no longer matches a finding, so the list can only shrink.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "..");
const baselinePath = path.join(scriptDirectory, "verify-baseline.json");

const sizeConfigName = "size-limit.config.js";
// check:package fits every limit to 2% headroom through this script.
const sizeBudgetCommand = "node ../../scripts/check-size-budget.mjs";

// Two capitals in a row mean an abbreviation kept its capitals.
const capitalRunExpression = /[A-Z]{2}/;

/**
 * @typedef {object} Finding
 * @property {keyof typeof ruleItems} rule
 * @property {string} key What the baseline lists. It holds no line number, so moving code does not change it.
 * @property {string} file Path from the package directory, with `/`.
 * @property {number} line
 * @property {string} message
 */

/**
 * @typedef {object} ExportedName
 * @property {string} name
 * @property {string} file Absolute path of the declaration.
 * @property {ts.Node} node The declaration.
 * @property {boolean} isType
 * @property {boolean} isDocumented Whether a declaration of this name has a JSDoc block. One overload is enough.
 */

/**
 * The checklist item each rule belongs to.
 */
export const ruleItems = {
    layout: "V-1",
    barrel: "V-1",
    "import-extension": "V-1",
    jsdoc: "V-3",
    guide: "V-4",
    "functions-row": "V-4",
    name: "V-5",
    interface: "V-5",
    "size-budget": "V-9",
};

/**
 * Checks one package.
 *
 * @param {string} packageDirectory Absolute package directory.
 * @returns {Finding[]} Every finding, including the ones in the baseline.
 * @example
 * findRuleViolations("/repository/packages/array")
 */
export function findRuleViolations(packageDirectory) {
    const manifest = JSON.parse(
        readFileSync(path.join(packageDirectory, "package.json"), "utf8"),
    );
    const sourceDirectory = path.join(packageDirectory, "src");
    const sources = createSourceReader();
    const files = listFiles(sourceDirectory).filter((file) =>
        file.endsWith(".ts"),
    );
    const entries = listEntryFiles(packageDirectory, manifest);

    /** @type {Finding[]} */
    const findings = [
        ...checkLayout(files, sources),
        ...checkBarrels(files, entries, sources),
        ...files.flatMap((file) => checkImports(file, sources)),
        ...files.flatMap((file) => checkInterfaces(file, sources)),
        ...checkExports({ packageDirectory, manifest, entries, sources }),
        ...checkSizeBudget(packageDirectory, manifest),
    ].map((finding) => ({
        ...finding,
        key: toPackagePath(packageDirectory, finding.key),
        file: toPackagePath(packageDirectory, finding.file),
    }));

    // Two entries may export the same declaration.
    const seen = new Set();
    return findings.filter(({ rule, key }) => {
        const id = `${rule} ${key}`;
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
    });
}

/**
 * Splits findings into new ones and known ones, and lists stale baseline entries.
 *
 * @param {Finding[]} findings Findings of one package.
 * @param {Partial<Record<string, string[]>>} [baseline] The package's entry in the baseline, keys per rule.
 * @returns {{ added: Finding[], known: Finding[], stale: { rule: string, key: string }[] }}
 */
export function compareWithBaseline(findings, baseline = {}) {
    const isKnown = ({ rule, key }) => baseline[rule]?.includes(key) === true;
    const stale = Object.entries(baseline).flatMap(([rule, keys]) =>
        (keys ?? [])
            .filter(
                (key) =>
                    !findings.some(
                        (finding) =>
                            finding.rule === rule && finding.key === key,
                    ),
            )
            .map((key) => ({ rule, key })),
    );
    return {
        added: findings.filter((finding) => !isKnown(finding)),
        known: findings.filter(isKnown),
        stale,
    };
}

/**
 * Writes one line per problem of a package.
 *
 * @param {string} name Package folder name.
 * @param {ReturnType<typeof compareWithBaseline>} comparison
 * @returns {string[]} Empty when the package has no new finding and no stale baseline entry.
 */
export function describeProblems(name, { added, stale }) {
    return [
        ...added.map(
            ({ rule, file, line, message }) =>
                `packages/${name}/${file}:${line} [${rule}] ${message}.`,
        ),
        ...stale.map(
            ({ rule, key }) =>
                `scripts/verify-baseline.json lists ${name} [${rule}] ${key}, which is fixed. Remove the entry.`,
        ),
    ];
}

/**
 * Reads the known findings of every package. Without a baseline file there
 * are none.
 *
 * @returns {Record<string, Partial<Record<string, string[]>>>} Rules and keys per package folder name.
 */
export function readBaseline() {
    if (!existsSync(baselinePath)) return {};
    return JSON.parse(readFileSync(baselinePath, "utf8"));
}

/**
 * @returns {(file: string) => ts.SourceFile} Parses each file once.
 */
function createSourceReader() {
    /** @type {Map<string, ts.SourceFile>} */
    const parsed = new Map();
    return (file) => {
        let source = parsed.get(file);
        if (source === undefined) {
            source = ts.createSourceFile(
                file,
                readFileSync(file, "utf8"),
                ts.ScriptTarget.Latest,
                true,
            );
            parsed.set(file, source);
        }
        return source;
    };
}

/**
 * @param {string} directory
 * @returns {string[]} Absolute paths of every file below the directory, sorted.
 */
function listFiles(directory) {
    return readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.join(entry.parentPath, entry.name))
        .sort();
}

/**
 * Finds the source file of each public entry.
 *
 * @param {string} packageDirectory
 * @param {{ exports?: Record<string, any> }} manifest
 * @returns {string[]} Absolute paths.
 * @throws {Error} When an entry has no source file.
 */
function listEntryFiles(packageDirectory, manifest) {
    return Object.entries(manifest.exports ?? {})
        .filter(([subpath]) => subpath !== "./package.json")
        .map(([subpath, target]) => {
            const source =
                typeof target === "string" ? target : target["@sgx4u/source"];
            const file = path.join(packageDirectory, String(source));
            if (!existsSync(file)) {
                throw new Error(
                    `${manifest.name}: the entry ${subpath} has no source file.`,
                );
            }
            return file;
        });
}

/**
 * A function folder holds `<name>.ts` and `<name>.test.ts`, and
 * `<name>.type.ts` when the function has a public type. A folder that groups
 * other files, such as `utils`, has no file of its own name, or only a
 * `.type.ts` with the types its files share.
 *
 * @param {string[]} files Source files.
 * @param {(file: string) => ts.SourceFile} sources
 * @returns {Finding[]}
 */
function checkLayout(files, sources) {
    const known = new Set(files);
    const folders = [...new Set(files.map((file) => path.dirname(file)))];
    return folders.flatMap((folder) => {
        const base = path.join(folder, path.basename(folder));
        const implementation = `${base}.ts`;
        const typeFile = `${base}.type.ts`;
        const testFile = `${base}.test.ts`;
        if (!known.has(implementation) && !known.has(testFile)) {
            return [];
        }

        const missing = [implementation, testFile].filter(
            (file) => !known.has(file),
        );
        if (!known.has(typeFile) && known.has(implementation)) {
            const declaresType = sources(implementation).statements.some(
                (statement) =>
                    isTypeDeclaration(statement) && isExported(statement),
            );
            if (declaresType) missing.push(typeFile);
        }
        return missing.map((file) => ({
            rule: /** @type {const} */ ("layout"),
            key: file,
            file,
            line: 1,
            message: "the function folder has no such file",
        }));
    });
}

/**
 * An `index.ts` and a public entry only re-export.
 *
 * @param {string[]} files
 * @param {string[]} entries
 * @param {(file: string) => ts.SourceFile} sources
 * @returns {Finding[]}
 */
function checkBarrels(files, entries, sources) {
    const barrels = new Set([
        ...files.filter((file) => path.basename(file) === "index.ts"),
        ...entries,
    ]);
    return [...barrels].flatMap((file) => {
        const other = sources(file).statements.find(
            (statement) =>
                !ts.isExportDeclaration(statement) ||
                statement.moduleSpecifier === undefined,
        );
        if (other === undefined) return [];

        return [
            {
                rule: /** @type {const} */ ("barrel"),
                key: file,
                file,
                line: lineOf(other),
                message: "the file holds more than re-exports",
            },
        ];
    });
}

/**
 * A relative import ends in `.js`, or in `.json` for a data file.
 *
 * @param {string} file
 * @param {(file: string) => ts.SourceFile} sources
 * @returns {Finding[]}
 */
function checkImports(file, sources) {
    /** @type {Finding[]} */
    const findings = [];
    /** @param {ts.Node} node */
    const visit = (node) => {
        const specifier = moduleSpecifierOf(node);
        if (specifier?.startsWith(".") && !/\.(js|json)$/.test(specifier)) {
            findings.push({
                rule: "import-extension",
                key: `${file} ${specifier}`,
                file,
                line: lineOf(node),
                message: `the import "${specifier}" does not end in .js`,
            });
        }
        ts.forEachChild(node, visit);
    };
    visit(sources(file));
    return findings;
}

/**
 * @param {ts.Node} node
 * @returns {string | undefined} The module a node imports from.
 */
function moduleSpecifierOf(node) {
    let specifier;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
        specifier = node.moduleSpecifier;
    } else if (
        ts.isCallExpression(node) &&
        node.expression.kind === ts.SyntaxKind.ImportKeyword
    ) {
        specifier = node.arguments[0];
    } else if (
        ts.isImportTypeNode(node) &&
        ts.isLiteralTypeNode(node.argument)
    ) {
        specifier = node.argument.literal;
    }
    return specifier !== undefined && ts.isStringLiteralLike(specifier)
        ? specifier.text
        : undefined;
}

/**
 * A shape is a `type`, unless a comment above the `interface` says
 * why, with the words "interface" and "because".
 *
 * @param {string} file
 * @param {(file: string) => ts.SourceFile} sources
 * @returns {Finding[]}
 */
function checkInterfaces(file, sources) {
    /** @type {Finding[]} */
    const findings = [];
    /** @param {ts.Node} node */
    const visit = (node) => {
        if (ts.isInterfaceDeclaration(node) && !explainsInterface(node)) {
            findings.push({
                rule: "interface",
                key: `${file} ${node.name.text}`,
                file,
                line: lineOf(node),
                message: `${node.name.text} is an interface. Use a type, or say why in a comment with "interface" and "because"`,
            });
        }
        ts.forEachChild(node, visit);
    };
    visit(sources(file));
    return findings;
}

/**
 * @param {ts.Node} node An interface, or the namespace around it.
 * @returns {boolean} Whether a comment above it, or above its namespace, gives the reason.
 */
function explainsInterface(node) {
    const { text } = node.getSourceFile();
    const comments =
        ts.getLeadingCommentRanges(text, node.getFullStart()) ?? [];
    const hasReason = comments
        .map((range) => text.slice(range.pos, range.end))
        .some(
            (comment) =>
                /\binterface\b/i.test(comment) && /\bbecause\b/i.test(comment),
        );
    if (hasReason) return true;

    const namespace = ts.findAncestor(node.parent, ts.isModuleDeclaration);
    return namespace !== undefined && explainsInterface(namespace);
}

/**
 * Checks the name, JSDoc block, guide and `FUNCTIONS.md` row of each export.
 *
 * Only the name is checked for a type: it has no guide and no row, and its
 * fields carry their own comments. A row can also be a section with the name
 * as its heading. A private package without `FUNCTIONS.md` has no reader
 * outside the repository, so its exports need neither.
 *
 * @param {{ packageDirectory: string, manifest: { private?: boolean }, entries: string[], sources: (file: string) => ts.SourceFile }} input
 * @returns {Finding[]}
 */
function checkExports({ packageDirectory, manifest, entries, sources }) {
    const functionsPath = path.join(packageDirectory, "FUNCTIONS.md");
    const hasReference = existsSync(functionsPath);
    const needsDocs = manifest.private !== true || hasReference;
    const rowNames = hasReference
        ? readRowNames(readFileSync(functionsPath, "utf8"))
        : new Set();

    return entries.flatMap((entry) =>
        listExports(entry, sources).flatMap((exported) => {
            const { name, file, node, isType, isDocumented } = exported;
            /** @type {Finding[]} */
            const findings = [];
            /**
             * @param {Finding["rule"]} rule
             * @param {string} message
             */
            const report = (rule, message) =>
                findings.push({
                    rule,
                    key: name,
                    file,
                    line: lineOf(node),
                    message,
                });

            if (capitalRunExpression.test(name)) {
                report("name", `${name} keeps an abbreviation in capitals`);
            }
            if (isType) return findings;

            if (!isDocumented) report("jsdoc", `${name} has no JSDoc block`);
            if (!needsDocs) return findings;

            const folder = path.dirname(file);
            const guides = [
                file.replace(/\.ts$/, ".md"),
                // One guide for a folder of similar functions.
                path.join(folder, `${path.basename(folder)}.md`),
            ];
            if (!guides.some((guide) => existsSync(guide))) {
                report("guide", `${name} has no guide next to its file`);
            }
            if (!rowNames.has(name)) {
                report("functions-row", `${name} has no row in FUNCTIONS.md`);
            }
            return findings;
        }),
    );
}

/**
 * Reads the names in the first column of every table and in the headings.
 *
 * @param {string} markdown
 * @returns {Set<string>}
 */
function readRowNames(markdown) {
    return new Set(
        [...markdown.matchAll(/^(?:\||#+)\s*\[?`(\w+)`/gm)].map(
            (match) => match[1],
        ),
    );
}

/**
 * Lists what a file exports, with the place each name is declared.
 *
 * @param {string} file Absolute path.
 * @param {(file: string) => ts.SourceFile} sources
 * @returns {ExportedName[]}
 * @throws {Error} When the file exports something this check cannot follow, so that nothing is skipped in silence.
 */
function listExports(file, sources) {
    const { statements } = sources(file);
    if (statements.some(ts.isExportAssignment)) {
        throw new Error(`${file}: a default export is not supported.`);
    }
    return [
        ...listDeclarations(statements.filter(isExported)),
        ...statements
            .filter(ts.isExportDeclaration)
            .flatMap((statement) => listReexports(statement, file, sources)),
    ];
}

/**
 * Lists the declared names once each, with the overloads of a function
 * together, and a value together with a type of the same name.
 *
 * @param {readonly ts.Statement[]} statements
 * @returns {ExportedName[]}
 */
function listDeclarations(statements) {
    /** @type {Map<string, ExportedName>} */
    const declarations = new Map();
    for (const statement of statements) {
        const isType = isTypeDeclaration(statement);
        const isDocumented = hasJsDoc(statement);
        for (const name of declaredNames(statement)) {
            const earlier = declarations.get(name);
            declarations.set(name, {
                name,
                // TypeScript writes the path with `/` on Windows too.
                file: path.resolve(statement.getSourceFile().fileName),
                node: earlier?.node ?? statement,
                isType: isType && earlier?.isType !== false,
                isDocumented: isDocumented || earlier?.isDocumented === true,
            });
        }
    }
    return [...declarations.values()];
}

/**
 * @param {ts.Statement} statement
 * @returns {string[]}
 */
function declaredNames(statement) {
    if (ts.isVariableStatement(statement)) {
        return statement.declarationList.declarations.map(({ name }) =>
            name.getText(),
        );
    }
    const { name } = /** @type {ts.DeclarationStatement} */ (statement);
    return name === undefined ? [] : [name.getText()];
}

/**
 * @param {ts.ExportDeclaration} statement
 * @param {string} file
 * @param {(file: string) => ts.SourceFile} sources
 * @returns {ExportedName[]}
 */
function listReexports(statement, file, sources) {
    const specifier = moduleSpecifierOf(statement);
    const available =
        specifier === undefined
            ? [
                  ...listDeclarations(sources(file).statements),
                  ...listImports(file, sources),
              ]
            : listExports(resolveSource(file, specifier), sources);
    const clause = statement.exportClause;
    if (clause === undefined) return available;
    if (!ts.isNamedExports(clause)) {
        throw new Error(
            `${file}:${lineOf(statement)}: "export * as" is not supported.`,
        );
    }

    return clause.elements.map((element) => {
        const originalName = (element.propertyName ?? element.name).text;
        const match = available.find(({ name }) => name === originalName);
        if (match === undefined) {
            throw new Error(
                `${file}:${lineOf(element)}: ${originalName} is not declared in ${specifier ?? "this file"}.`,
            );
        }
        return { ...match, name: element.name.text };
    });
}

/**
 * Lists the names a file imports by name from its own package.
 *
 * @param {string} file
 * @param {(file: string) => ts.SourceFile} sources
 * @returns {ExportedName[]}
 */
function listImports(file, sources) {
    return sources(file)
        .statements.filter(ts.isImportDeclaration)
        .flatMap((statement) => {
            const specifier = moduleSpecifierOf(statement);
            const bindings = statement.importClause?.namedBindings;
            if (
                !specifier?.startsWith(".") ||
                bindings === undefined ||
                !ts.isNamedImports(bindings)
            ) {
                return [];
            }

            const available = listExports(
                resolveSource(file, specifier),
                sources,
            );
            return bindings.elements.flatMap((element) => {
                const originalName = (element.propertyName ?? element.name)
                    .text;
                return available
                    .filter(({ name }) => name === originalName)
                    .map((match) => ({ ...match, name: element.name.text }));
            });
        });
}

/**
 * @param {string} file The file that holds the specifier.
 * @param {string} specifier
 * @returns {string} Absolute path of the source file.
 * @throws {Error} When the specifier names another package.
 */
function resolveSource(file, specifier) {
    if (!specifier.startsWith(".")) {
        throw new Error(
            `${file}: a re-export from ${specifier} is not supported.`,
        );
    }
    return path.resolve(path.dirname(file), specifier.replace(/\.js$/, ".ts"));
}

/**
 * Each size budget is in `size-limit.config.js`, checked by `check:package`
 * through `scripts/check-size-budget.mjs`.
 *
 * A published package has a budget. A private package has one when it
 * depends on size-limit.
 *
 * @param {string} packageDirectory
 * @param {{ private?: boolean, scripts?: Record<string, string>, devDependencies?: Record<string, string>, "size-limit"?: unknown }} manifest
 * @returns {Finding[]}
 */
function checkSizeBudget(packageDirectory, manifest) {
    const scripts = manifest.scripts ?? {};
    const usesSizeLimit =
        manifest.private !== true ||
        manifest.devDependencies?.["size-limit"] !== undefined;
    /** @type {Finding[]} */
    const findings = [];
    /**
     * @param {string} key
     * @param {string} file
     * @param {string} message
     */
    const report = (key, file, message) =>
        findings.push({ rule: "size-budget", key, file, line: 1, message });

    if (
        usesSizeLimit &&
        !existsSync(path.join(packageDirectory, sizeConfigName))
    ) {
        report(sizeConfigName, sizeConfigName, "the size budget is missing");
    }
    if (manifest["size-limit"] !== undefined) {
        report(
            "size-limit field",
            "package.json",
            `the "size-limit" field belongs in ${sizeConfigName}`,
        );
    }
    for (const name of readdirSync(packageDirectory)) {
        if (name.startsWith(".size-limit")) {
            report(name, name, `the budget belongs in ${sizeConfigName}`);
        }
    }

    if (
        usesSizeLimit &&
        !(scripts["check:package"] ?? "")
            .split("&&")
            .some((part) => part.trim() === sizeBudgetCommand)
    ) {
        report(
            "check:package script",
            "package.json",
            `the check:package script does not run ${sizeBudgetCommand}`,
        );
    }
    for (const [name, command] of Object.entries(scripts)) {
        const runsWithoutConfig = command
            .split("&&")
            .map((part) => part.trim())
            .some(
                (part) =>
                    /^size-limit\b/.test(part) &&
                    !part.includes(`--config ./${sizeConfigName}`),
            );
        if (runsWithoutConfig) {
            report(
                `${name} script`,
                "package.json",
                `the ${name} script runs size-limit without --config ./${sizeConfigName}`,
            );
        }
    }
    return findings;
}

/**
 * @param {ts.Statement} statement
 * @returns {boolean} Also `true` for a `declare namespace`, which only groups types here.
 */
function isTypeDeclaration(statement) {
    return (
        ts.isTypeAliasDeclaration(statement) ||
        ts.isInterfaceDeclaration(statement) ||
        ts.isModuleDeclaration(statement)
    );
}

/**
 * @param {ts.Statement} statement
 */
function isExported(statement) {
    return (
        ts.canHaveModifiers(statement) &&
        ts
            .getModifiers(statement)
            ?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword) === true
    );
}

/**
 * @param {ts.Node} node
 */
function hasJsDoc(node) {
    return ts.getJSDocCommentsAndTags(node).some(ts.isJSDoc);
}

/**
 * @param {ts.Node} node
 * @returns {number} Line of the first token, counted from 1.
 */
function lineOf(node) {
    const source = node.getSourceFile();
    return source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
}

/**
 * Makes the absolute path at the start of a text relative to the package.
 *
 * @param {string} packageDirectory
 * @param {string} text
 */
function toPackagePath(packageDirectory, text) {
    return text.startsWith(packageDirectory)
        ? text
              .slice(packageDirectory.length + 1)
              .split(path.sep)
              .join("/")
        : text;
}

function main() {
    const packagesDirectory = path.join(repositoryRoot, "packages");
    const baseline = readBaseline();
    const names = existsSync(packagesDirectory)
        ? readdirSync(packagesDirectory)
        : [];
    const problems = Object.keys(baseline)
        .filter((name) => !names.includes(name))
        .map(
            (name) =>
                `scripts/verify-baseline.json lists ${name}, which is not a package.`,
        );
    let knownCount = 0;
    for (const name of names) {
        const comparison = compareWithBaseline(
            findRuleViolations(path.join(packagesDirectory, name)),
            baseline[name],
        );
        knownCount += comparison.known.length;
        problems.push(...describeProblems(name, comparison));
    }

    if (problems.length > 0) {
        console.error(problems.join("\n"));
        process.exitCode = 1;
        return;
    }
    console.log(
        `The package rules hold in ${names.length} packages. The baseline has ${knownCount} known findings.`,
    );
}

if (
    process.argv[1] &&
    path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
    main();
}

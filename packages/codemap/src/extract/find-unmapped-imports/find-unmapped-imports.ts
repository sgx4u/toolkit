import { Node, ts } from "ts-morph";
import type { StringLiteral } from "ts-morph";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import type { SourceFileEntryType } from "../list-source-files/list-source-files.type.js";
import { toMappedFilePath } from "../to-mapped-file-path/to-mapped-file-path.js";
import type { UnmappedImportsType } from "./find-unmapped-imports.type.js";

/**
 * The end of an import that names a file that is not code, such as
 * `./theme.css`. A dot alone does not make one: `./user.service` is code.
 */
const ASSET =
    /\.(?:css|scss|sass|less|svg|png|jpe?g|gif|webp|avif|ico|json|woff2?|ttf|otf|eot|md|mdx|txt|html|ya?ml|csv|pdf|mp3|mp4|webm|wasm|node|graphql|vue|svelte|astro)$/u;

/** How many unresolved alias imports the warning names. */
const NAMED_ALIAS_COUNT = 3;

/**
 * Adds to `found` each import in some files of a configured package that does
 * not reach a file on the map, and each import that matches a tsconfig `paths`
 * alias and resolves to no file.
 */
export function collectUnmappedImports(options: {
    root: string;
    entries: readonly SourceFileEntryType[];
    sourcePaths: ReadonlySet<string>;
    packageNames: readonly string[];
    found: UnmappedImportsType;
}): void {
    const { root, entries, sourcePaths, packageNames, found } = options;

    for (const { path: filePath, sourceFile } of entries) {
        const compilerOptions = sourceFile.getProject().compilerOptions.get();
        // `*` alone matches every import, so it says nothing about an alias.
        const aliases = Object.keys(compilerOptions.paths ?? {}).filter(
            (pattern) => pattern !== "*",
        );

        for (const literal of sourceFile.getImportStringLiterals()) {
            const specifier = literal.getLiteralValue();
            const name = packageNames.find(
                (candidate) =>
                    specifier === candidate ||
                    specifier.startsWith(`${candidate}/`),
            );
            if (name !== undefined) {
                if (
                    !ASSET.test(specifier.slice(name.length)) &&
                    !reachesMap({ root, literal, sourcePaths })
                ) {
                    const files = found.importers.get(specifier) ?? new Set();
                    found.importers.set(specifier, files.add(filePath));
                }
            } else if (
                !specifier.startsWith(".") &&
                // A bundler reads a `?query`, so no file has that name.
                !specifier.includes("?") &&
                !ASSET.test(specifier) &&
                aliases.some((alias) => matchesAlias(specifier, alias)) &&
                ts.resolveModuleName(
                    specifier,
                    sourceFile.getFilePath(),
                    compilerOptions,
                    ts.sys,
                ).resolvedModule === undefined
            ) {
                found.unresolvedAliases.add(specifier);
            }
        }
    }
}

/**
 * One warning per specifier of a configured package, because nothing links the
 * two packages there, then one that counts the unresolved alias imports.
 */
export function formatUnmappedImports(found: UnmappedImportsType): string[] {
    const { importers, unresolvedAliases } = found;
    const warnings = [...importers.keys()]
        .sort(compareCodeUnits)
        .map((specifier) => {
            const [first, ...others] = importers.get(specifier) as Set<string>;
            const more =
                others.length === 0 ? "" : ` and ${others.length} more`;

            return `the import "${specifier}" does not reach a mapped file, so no use through it is listed (imported by ${first}${more})`;
        });
    if (unresolvedAliases.size === 0) {
        return warnings;
    }

    const sorted = [...unresolvedAliases].sort(compareCodeUnits);
    const named = sorted
        .slice(0, NAMED_ALIAS_COUNT)
        .map((specifier) => `"${specifier}"`)
        .join(", ");
    const more =
        sorted.length > NAMED_ALIAS_COUNT
            ? ` and ${sorted.length - NAMED_ALIAS_COUNT} more`
            : "";
    const count =
        sorted.length === 1
            ? "1 import matches"
            : `${sorted.length} imports match`;

    return [
        ...warnings,
        `${count} a tsconfig path alias but no file, so no use through an alias like this is listed: ${named}${more}`,
    ];
}

/** Whether an import resolves to a file on the map. */
function reachesMap(options: {
    root: string;
    literal: StringLiteral;
    sourcePaths: ReadonlySet<string>;
}): boolean {
    const { root, literal, sourcePaths } = options;
    const target = literal.getSymbol()?.getDeclarations()[0];

    return (
        Node.isSourceFile(target) &&
        toMappedFilePath({ root, sourceFile: target, sourcePaths }) !==
            undefined
    );
}

/** Whether a specifier fits a `paths` pattern, which holds at most one `*`. */
function matchesAlias(specifier: string, pattern: string): boolean {
    const [prefix = "", suffix] = pattern.split("*");

    return suffix === undefined
        ? specifier === pattern
        : specifier.length >= prefix.length + suffix.length &&
              specifier.startsWith(prefix) &&
              specifier.endsWith(suffix);
}

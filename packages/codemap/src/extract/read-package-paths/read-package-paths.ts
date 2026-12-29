import { readFileSync } from "node:fs";
import path from "node:path";
import { ts } from "ts-morph";
import type {
    CodemapConfigType,
    ResolvedPackageType,
} from "../../config/load-config/load-config.type.js";
import { removeBom } from "../../utils/remove-bom.util.js";
import type { PackagePathsType, PathsType } from "./read-package-paths.type.js";

/** The parts of a `package.json` that say what an import of the package loads. */
type ManifestType = Record<string, unknown> & { name: string };

/** Where a package's build reads from and writes to, when its tsconfig says. */
type FoldersType = {
    rootDir?: string | undefined;
    outDir?: string | undefined;
};

/** A file that TypeScript reads as source, so not a declaration file. */
const SOURCE_FILE = /(?<!\.d)(?<!\.d\.[cm])\.[cm]?tsx?$/u;

/** The extensions a built file has over the source file it came from. */
const BUILT_EXTENSION = /(\.d\.[cm]?ts|\.[cm]?[jt]sx?)$/u;

/** A leading folder that usually holds build output, with its format folder. */
const BUILD_FOLDER =
    /^(dist|build|lib|out|es|esm|cjs)(\/(esm|cjs|es|types))?(\/|$)/u;

/**
 * Maps each import of a configured package, its main entry and its subpath
 * exports, to the source file it is built from. TypeScript then resolves the
 * import to the source whether or not the package is built.
 *
 * A target of `package.json` that is a source file is taken as it is. A built
 * one is mapped back through the `outDir` and `rootDir` of the package's
 * tsconfig, or by the usual names, such as `dist/x.js` to `src/x.ts`.
 */
export function readPackagePaths(config: CodemapConfigType): PackagePathsType {
    const packageNames: string[] = [];
    const paths: PathsType = {};
    for (const sourcePackage of config.packages) {
        const manifest = readManifest(sourcePackage.directory);
        if (manifest === undefined) {
            continue;
        }

        packageNames.push(manifest.name);
        const folders = readFolders(sourcePackage);
        for (const [subpath, targets] of listExports(manifest)) {
            const candidates = listCandidates({
                directory: sourcePackage.directory,
                subpath,
                targets,
                folders,
            });
            const key = `${manifest.name}${subpath.slice(1)}`;
            // TypeScript tries each file of a pattern, so none is checked here.
            const found = key.includes("*")
                ? candidates
                : candidates.filter(ts.sys.fileExists).slice(0, 1);
            if (found.length > 0) {
                paths[key] = found;
            }
        }
    }

    return { packageNames, paths };
}

/** The `package.json` of a folder, when it is there, valid and names a package. */
function readManifest(directory: string): ManifestType | undefined {
    try {
        const text = readFileSync(path.join(directory, "package.json"), "utf8");
        const manifest = JSON.parse(removeBom(text)) as ManifestType | null;
        return typeof manifest?.name === "string" ? manifest : undefined;
    } catch {
        return undefined;
    }
}

/** Reads the `rootDir` and `outDir` of a package's tsconfig. */
function readFolders(sourcePackage: ResolvedPackageType): FoldersType {
    const { tsconfig } = sourcePackage;
    const { rootDir, outDir } = ts.parseJsonConfigFileContent(
        // TypeScript asserts, rather than reports, when the path has `\`.
        ts.readConfigFile(tsconfig.split(path.sep).join("/"), ts.sys.readFile)
            .config ?? {},
        // Only the options are needed, so no folder is listed.
        { ...ts.sys, readDirectory: () => [] },
        path.dirname(tsconfig),
    ).options;

    return { rootDir, outDir };
}

/** Each subpath the package offers, `.` first, with the files it names. */
function listExports(manifest: ManifestType): [string, string[]][] {
    const { exports } = manifest;
    if (exports === undefined) {
        const entries = ["source", "types", "typings", "module", "main"];
        return [
            [".", listTargets(entries.map((field) => manifest[field]))],
            // Without `exports`, any file of the package can be imported.
            ["./*", ["./*"]],
        ];
    }

    const isSubpathMap =
        typeof exports === "object" &&
        exports !== null &&
        Object.keys(exports).some((key) => key.startsWith("."));
    if (!isSubpathMap) {
        return [[".", listTargets(exports)]];
    }

    return Object.entries(exports as Record<string, unknown>)
        .map(([subpath, value]): [string, string[]] => [
            subpath,
            listTargets(value),
        ])
        .filter(([, targets]) => targets.length > 0);
}

/** Every file path in an `exports` value, whatever conditions hold it. */
function listTargets(value: unknown): string[] {
    if (typeof value === "string") {
        return [value];
    }

    return typeof value === "object" && value !== null
        ? Object.values(value).flatMap(listTargets)
        : [];
}

/** The source files an import of a subpath may stand for, the likeliest first. */
function listCandidates(options: {
    directory: string;
    subpath: string;
    targets: string[];
    folders: FoldersType;
}): string[] {
    const { directory, subpath, targets, folders } = options;
    const relative = targets.map((target) => path.posix.normalize(target));
    const name = subpath === "." ? "index" : subpath.slice(2);
    const stems = [
        ...relative.flatMap((target) =>
            listSourceStems({ directory, target, folders }),
        ),
        `src/${name}`,
        name,
    ];
    const files = [
        ...relative.filter((target) => SOURCE_FILE.test(target)),
        ...stems.flatMap((stem) =>
            [".ts", ".tsx", ".mts", ".cts", "/index.ts", "/index.tsx"].map(
                (ending) => `${stem}${ending}`,
            ),
        ),
    ];
    const root = directory.split(path.sep).join("/");

    return [...new Set(files.map((file) => path.posix.join(root, file)))];
}

/** The source paths, without extension, a built target may come from. */
function listSourceStems(options: {
    directory: string;
    target: string;
    folders: FoldersType;
}): string[] {
    const { directory, target, folders } = options;
    const stem = target.replace(BUILT_EXTENSION, "");
    const stems: string[] = [];

    const { outDir, rootDir } = folders;
    if (outDir !== undefined) {
        const inOutDir = path
            .relative(outDir, path.join(directory, stem))
            .split(path.sep)
            .join("/");
        if (!inOutDir.startsWith("..") && !path.isAbsolute(inOutDir)) {
            const source = path
                .relative(directory, rootDir ?? path.join(directory, "src"))
                .split(path.sep)
                .join("/");
            stems.push(path.posix.join(source, inOutDir));
        }
    }

    if (BUILD_FOLDER.test(stem)) {
        const rest = stem.replace(BUILD_FOLDER, "");
        stems.push(path.posix.join("src", rest), rest || "index");
    }

    return [...stems, stem];
}

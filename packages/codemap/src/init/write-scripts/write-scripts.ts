import type { CodemapScriptsType } from "./write-scripts.type.js";
import { formatOption } from "../../utils/format-option.util.js";
import { removeBom } from "../../utils/remove-bom.util.js";

/** The two scripts a repository adds to its root `package.json`. */
export function createScripts(options: {
    configPath: string | undefined;
    docsPath: string | undefined;
    hasBrain: boolean;
}): CodemapScriptsType {
    const config = formatOption("--config", options.configPath);
    const docs = formatOption("--docs", options.docsPath);
    const chain = (commands: readonly string[]): string =>
        commands.map((command) => `codemap ${command}${config}`).join(" && ");

    if (!options.hasBrain) {
        return {
            codemap: chain(["update", "ack --all-edited", "build", "check"]),
            "codemap:ci": chain(["check --strict", "build --check"]),
        };
    }

    return {
        codemap: chain([
            "update",
            "ack --all-edited",
            `tasks${docs}`,
            "build",
            "check",
            `docs-check${docs}`,
        ]),
        "codemap:ci": chain([
            "check --strict",
            `docs-check${docs}`,
            "build --check",
        ]),
    };
}

/**
 * Puts the two scripts in a `package.json`.
 * @throws {Error} When the text is not a JSON object, its `scripts` is not an object, or a script of the same name has other text and `isForced` is `false`. The message says what is wrong.
 */
export function writeScripts(
    text: string,
    scripts: CodemapScriptsType,
    isForced = false,
): string {
    const content = removeBom(text);
    const packageJson = parsePackageJson(content);
    const existing = (packageJson["scripts"] ?? {}) as Record<string, unknown>;
    const differing = (Object.keys(scripts) as (keyof CodemapScriptsType)[])
        .filter((name) => name in existing && existing[name] !== scripts[name])
        .sort();
    if (differing.length > 0 && !isForced) {
        throw new Error(
            `package.json already has a different ${differing.join(" and ")} script. Run it with --force to replace ${differing.length === 1 ? "it" : "them"}.`,
        );
    }

    const indentation = /^[{]\r?\n([ \t]+)/u.exec(content)?.[1] ?? "    ";

    const json = JSON.stringify(
        { ...packageJson, scripts: { ...existing, ...scripts } },
        null,
        indentation,
    );

    const finalNewline = /\r?\n$/u.exec(text)?.[0] ?? "";
    const mark = content === text ? "" : "\uFEFF";

    return `${mark}${text.includes("\r\n") ? json.replaceAll("\n", "\r\n") : json}${finalNewline}`;
}

/** Parses `package.json`, and throws when scripts cannot be added to it. */
function parsePackageJson(text: string): Record<string, unknown> {
    let value: unknown;
    try {
        value = JSON.parse(text);
    } catch (error) {
        throw new Error(
            `package.json is not valid JSON: ${(error as Error).message}`,
            { cause: error },
        );
    }

    if (!isPlainObject(value)) {
        throw new Error("package.json must hold a JSON object.");
    }
    if ("scripts" in value && !isPlainObject(value["scripts"])) {
        throw new Error('"scripts" in package.json must be an object.');
    }

    return value;
}

/** Whether a value is a JSON object, not a list or `null`. */
function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

import type { ProgramNameType } from "../data/program-rules.data.js";
import { createCodeCursor } from "./code-cursor.util.js";
import type { CodeSpanType } from "./code-cursor.util.js";
import { scanCss } from "./scan-css.util.js";
import { scanDiff } from "./scan-diff.util.js";
import { scanMarkup, scanPhp } from "./scan-markup.util.js";
import { scanProgram } from "./scan-program.util.js";
import { scanShell } from "./scan-shell.util.js";
import { scanYaml } from "./scan-yaml.util.js";

/** The other names of each language, in lower case, separated by a space. */
const languageNames: Record<ProgramNameType, string> &
    Record<"html" | "css" | "yaml" | "bash" | "diff", string> = {
    javascript: "js mjs cjs jsx",
    typescript: "ts mts cts",
    tsx: "",
    json: "jsonc json5",
    html: "htm xml svg",
    css: "scss",
    python: "py",
    bash: "sh shell zsh",
    sql: "",
    yaml: "yml",
    java: "",
    c: "h",
    cpp: "c++ cc hpp",
    csharp: "c# cs",
    go: "golang",
    rust: "rs",
    php: "",
    ruby: "rb",
    swift: "",
    kotlin: "kt kts",
    dart: "",
    scala: "sc",
    powershell: "ps1 psm1 pwsh ps",
    r: "",
    perl: "pl pm",
    lua: "",
    visualbasic: "vb vbnet vba",
    matlab: "octave",
    diff: "patch",
};

/**
 * Splits `code` into spans that touch and cover all of it. An unknown
 * language gives one plain span, and empty code gives none.
 */
export function scanCode(code: string, language: string): CodeSpanType[] {
    const cursor = createCodeCursor(code);
    const name = findLanguage(language.toLowerCase());
    if (name === "html") scanMarkup(cursor);
    else if (name === "css") scanCss(cursor);
    else if (name === "yaml") scanYaml(cursor);
    else if (name === "bash") scanShell(cursor);
    else if (name === "diff") scanDiff(cursor);
    else if (name === "php") scanPhp(cursor);
    else if (name !== undefined) scanProgram(cursor, name);
    if (cursor.index < code.length) {
        cursor.spans.push({ type: "plain", end: code.length });
    }

    return cursor.spans;
}

/** The full name of a language by any of its names. */
function findLanguage(name: string): keyof typeof languageNames | undefined {
    const languages = Object.keys(
        languageNames,
    ) as (keyof typeof languageNames)[];

    return languages.find(
        (language) =>
            language === name ||
            (name !== "" && languageNames[language].split(" ").includes(name)),
    );
}

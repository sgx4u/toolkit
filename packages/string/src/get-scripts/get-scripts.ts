import { scriptNamesData } from "../data/script-names.data.js";

let scriptPatterns: [string, RegExp][] | undefined;

/**
 * Lists the Unicode scripts a text is written in, such as `Latin` or `Greek`.
 *
 * The names are Unicode's, sorted, each given once. Spaces, ASCII digits, most
 * punctuation and emoji belong to no script, so a text of only those gives
 * `[]`, as an empty text does. The digits of a script, such as the Arabic-Indic
 * ones, belong to it. A script the runtime does not know yet is not listed.
 *
 * @example
 * getScripts("Hello, мир"); // ["Cyrillic", "Latin"]
 * getScripts("123 !"); // []
 * @see {@link isMixedScript}
 */
export function getScripts(text: string): string[] {
    return readScriptPatterns()
        .filter(([, pattern]) => pattern.test(text))
        .map(([name]) => name);
}

/** Builds one pattern for each script the runtime knows, once. */
function readScriptPatterns(): [string, RegExp][] {
    scriptPatterns ??= scriptNamesData
        .split(" ")
        .flatMap((name): [string, RegExp][] => {
            try {
                return [[name, new RegExp(`\\p{Script=${name}}`, "u")]];
            } catch {
                return [];
            }
        });

    return scriptPatterns;
}

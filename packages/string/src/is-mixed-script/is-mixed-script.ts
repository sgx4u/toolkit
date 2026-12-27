import { scriptNamesData } from "../data/script-names.data.js";

/** A character that belongs to some scripts, not to all of them. */
const ownScriptPattern = /[^\p{scx=Zyyy}\p{scx=Zinh}\p{scx=Zzzz}]/u;

/**
 * Each finds a character outside one set of scripts that may be mixed: Latin
 * with those of Japanese, of Korean or of Chinese.
 */
const outsideAllowedMixPatterns = [
    /[^\p{scx=Zyyy}\p{scx=Zinh}\p{scx=Zzzz}\p{scx=Latn}\p{scx=Hani}\p{scx=Hira}\p{scx=Kana}]/u,
    /[^\p{scx=Zyyy}\p{scx=Zinh}\p{scx=Zzzz}\p{scx=Latn}\p{scx=Hani}\p{scx=Hang}]/u,
    /[^\p{scx=Zyyy}\p{scx=Zinh}\p{scx=Zzzz}\p{scx=Latn}\p{scx=Hani}\p{scx=Bopo}]/u,
];

type ScriptPatternsType = { inside: RegExp; outside: RegExp };

let scriptPatterns: ScriptPatternsType[] | undefined;

/**
 * Tells whether a text mixes scripts in a way that ordinary writing does not.
 *
 * This is the "highly restrictive" rule of UTS #39. One script is never mixed.
 * Latin may be written with Japanese (Han, Hiragana, Katakana), with Korean
 * (Han, Hangul) or with Chinese (Han, Bopomofo). Every other mix is `true`,
 * such as Latin with Cyrillic. Spaces and most digits and punctuation belong to
 * every script and do not count. A character that only some scripts use, such
 * as the Arabic-Indic digits or the Japanese long vowel mark, counts as one of
 * those scripts (Unicode's `Script_Extensions`).
 *
 * @example
 * isMixedScript("p\u0430ypal"); // true
 * isMixedScript("Tokyo 東京"); // false
 * @see {@link getScripts}
 */
export function isMixedScript(text: string): boolean {
    const first = ownScriptPattern.exec(text)?.[0];
    if (first === undefined) return false;
    if (outsideAllowedMixPatterns.some((pattern) => !pattern.test(text)))
        return false;

    // One script for the whole text must be one of the first character's.
    return !readScriptPatterns().some(
        ({ inside, outside }) => inside.test(first) && !outside.test(text),
    );
}

/** Builds the two patterns of each script the runtime knows, once. */
function readScriptPatterns(): ScriptPatternsType[] {
    scriptPatterns ??= scriptNamesData
        .split(" ")
        .flatMap((name): ScriptPatternsType[] => {
            try {
                return [
                    {
                        inside: new RegExp(`\\p{scx=${name}}`, "u"),
                        outside: new RegExp(
                            `[^\\p{scx=${name}}\\p{scx=Zyyy}\\p{scx=Zinh}\\p{scx=Zzzz}]`,
                            "u",
                        ),
                    },
                ];
            } catch {
                return [];
            }
        });

    return scriptPatterns;
}

import {
    defaultFalsyTokens,
    defaultTruthyTokens,
} from "../constants/default-tokens.constants.js";
import { localeWordsByLanguage } from "../data/locale-words.data.js";
import type { WordListModeType } from "../parse-boolean/parse-boolean.type.js";
import { formatExpectedError } from "@sgx4u/internal";

import type { NormalizedParseRequestType } from "./normalize-parse-request.util.js";
import { languageSubtag } from "./language-subtag.util.js";
import { foldEnglishToken, foldLocaleToken } from "./locale-case.util.js";

/**
 * Option bag before validation. Absent fields use the parse defaults.
 */
export type RawParseOptionsType = {
    locale?: unknown;
    truthyWords?: unknown;
    falsyWords?: unknown;
    wordListMode?: unknown;
    caseSensitive?: unknown;
    trim?: unknown;
    lenient?: unknown;
    fallback?: unknown;
};

/**
 * Word lists after validation, trim, and case-folding.
 *
 * English tokens, locale yes/no words, and custom words stay in separate
 * sets because they are folded differently. `fallback` is stored here and
 * applied by the caller only for `parseBoolean`.
 */
export type ResolvedParseSettingsType = {
    caseSensitive: boolean;
    trim: boolean;
    lenient: boolean;
    locale: string | undefined;
    fallback: boolean | undefined;
    truthy: ReadonlySet<string>;
    falsy: ReadonlySet<string>;
    localeTruthy: ReadonlySet<string>;
    localeFalsy: ReadonlySet<string>;
    customTruthy: ReadonlySet<string>;
    customFalsy: ReadonlySet<string>;
};

let defaultSettings: ResolvedParseSettingsType | undefined;

/**
 * Settings for one parse call, built only when the caller set an option.
 *
 * A call with no options always resolves to the same word sets, so they are
 * built once and shared. The sets are never written to after they are built.
 * A call that sets any option builds its own, so no setting can leak from
 * one call into the next.
 *
 * @param request - The call, split into its value and the options it set.
 * @throws {@link TypeError} When a provided option has the wrong type.
 * @throws {@link RangeError} When a custom word is already on the other side after trim and case-folding, in the folds used for matching.
 */
export function resolveRequestSettings(
    request: NormalizedParseRequestType,
    functionName: string,
): ResolvedParseSettingsType {
    if (request.providedKeys.size > 0) {
        return resolveParseSettings(request.options, functionName, "");
    }

    defaultSettings ??= resolveParseSettings({}, functionName, "");
    return defaultSettings;
}

/**
 * Validates parse options and builds the word sets they imply.
 *
 * `createBoolean` calls this once so a bad config fails before the first
 * value arrives, and keeps the result for calls that set no option. The same word on both sides,
 * after trim and case-folding, throws. An empty word is skipped so it cannot
 * match an empty string.
 *
 * @throws {@link TypeError} When a provided option has the wrong type, or `wordListMode` is not `"extend"` or `"replace"`.
 * @throws {@link RangeError} When a custom word is already on the other side after trim and case-folding, in the folds used for matching.
 */
export function resolveParseSettings(
    options: RawParseOptionsType,
    functionName: string,
    pathPrefix: string,
): ResolvedParseSettingsType {
    const locale = readLocale({
        locale: options.locale,
        functionName,
        localePath: optionPath(pathPrefix, "locale"),
    });
    const wordListMode = readWordListMode({
        wordListMode: options.wordListMode,
        functionName,
        wordListModePath: optionPath(pathPrefix, "wordListMode"),
    });
    const caseSensitive = readBooleanOption({
        value: options.caseSensitive,
        functionName,
        name: optionPath(pathPrefix, "caseSensitive"),
    });
    const trim = readBooleanOption({
        value: options.trim,
        functionName,
        name: optionPath(pathPrefix, "trim"),
        defaultValue: true,
    });
    const lenient = readBooleanOption({
        value: options.lenient,
        functionName,
        name: optionPath(pathPrefix, "lenient"),
    });
    const fallback = readOptionalBoolean({
        value: options.fallback,
        functionName,
        name: optionPath(pathPrefix, "fallback"),
    });
    const customTruthyWords = readStringArray({
        value: options.truthyWords,
        functionName,
        name: optionPath(pathPrefix, "truthyWords"),
    });
    const customFalsyWords = readStringArray({
        value: options.falsyWords,
        functionName,
        name: optionPath(pathPrefix, "falsyWords"),
    });

    const truthy = new Set<string>();
    const falsy = new Set<string>();
    const localeTruthy = new Set<string>();
    const localeFalsy = new Set<string>();
    const customTruthy = new Set<string>();
    const customFalsy = new Set<string>();
    const truthySeen = new Set<string>();
    const falsySeen = new Set<string>();

    const addWords = ({
        side,
        tokens,
        fold,
        bucket,
    }: {
        side: "truthy" | "falsy";
        tokens: readonly string[];
        fold: (token: string) => string;
        bucket: Set<string>;
    }): void => {
        const otherEnglish = side === "truthy" ? falsy : truthy;

        for (const token of tokens) {
            // A candidate is matched against the English lists first, with the
            // English fold. A word whose English fold sits in the other English
            // list would lose to it, as Turkish `DISABLED` loses to `disabled`.
            const englishWord = foldEnglishWord(trim ? token.trim() : token);

            addWord({
                side,
                token,
                word: fold(token),
                clashesWithEnglish: otherEnglish.has(englishWord),
                bucket,
                truthySeen,
                falsySeen,
                functionName,
                pathPrefix,
            });
        }
    };
    // English tokens have no surrounding whitespace. Locale and custom words
    // are trimmed when that option is on, then folded like the candidate.
    const foldEnglishWord = (token: string): string =>
        foldEnglishToken({ token, caseSensitive });
    const foldLocalizedWord = (token: string): string => {
        const trimmed = trim ? token.trim() : token;
        return foldLocaleToken({ token: trimmed, caseSensitive, locale });
    };

    if (wordListMode === "extend") {
        addWords({
            side: "truthy",
            tokens: defaultTruthyTokens,
            fold: foldEnglishWord,
            bucket: truthy,
        });
        addWords({
            side: "falsy",
            tokens: defaultFalsyTokens,
            fold: foldEnglishWord,
            bucket: falsy,
        });

        const localeEntry =
            locale === undefined
                ? undefined
                : localeWordsByLanguage[languageSubtag(locale)];

        if (localeEntry !== undefined) {
            addWords({
                side: "truthy",
                tokens: localeEntry.truthy,
                fold: foldLocalizedWord,
                bucket: localeTruthy,
            });
            addWords({
                side: "falsy",
                tokens: localeEntry.falsy,
                fold: foldLocalizedWord,
                bucket: localeFalsy,
            });
        }
    }

    addWords({
        side: "truthy",
        tokens: customTruthyWords,
        fold: foldLocalizedWord,
        bucket: customTruthy,
    });
    addWords({
        side: "falsy",
        tokens: customFalsyWords,
        fold: foldLocalizedWord,
        bucket: customFalsy,
    });

    return {
        caseSensitive,
        trim,
        lenient,
        locale,
        fallback,
        truthy,
        falsy,
        localeTruthy,
        localeFalsy,
        customTruthy,
        customFalsy,
    };
}

/**
 * @returns A string locale, or `undefined` when the caller omitted it.
 * @throws {@link TypeError} When `locale` is provided and is not a string.
 */
function readLocale({
    locale,
    functionName,
    localePath,
}: {
    locale: unknown;
    functionName: string;
    localePath: string;
}): string | undefined {
    if (locale === undefined) return undefined;
    if (typeof locale !== "string") {
        throw new TypeError(
            formatExpectedError(functionName, localePath, "a string", locale),
        );
    }

    return locale;
}

/**
 * @returns `"extend"` when omitted.
 * @throws {@link TypeError} When the mode is not `"extend"` or `"replace"`.
 */
function readWordListMode({
    wordListMode,
    functionName,
    wordListModePath,
}: {
    wordListMode: unknown;
    functionName: string;
    wordListModePath: string;
}): WordListModeType {
    if (wordListMode === undefined || wordListMode === "extend") {
        return "extend";
    }
    if (wordListMode === "replace") return "replace";

    throw new TypeError(
        formatExpectedError(
            functionName,
            wordListModePath,
            '"extend" or "replace"',
            wordListMode,
        ),
    );
}

/**
 * @param name - Option name used in the error.
 * @returns The flag the caller set, or `defaultValue`.
 * @throws {@link TypeError} When `value` is provided and is not a boolean.
 */
function readBooleanOption({
    value,
    name,
    functionName,
    defaultValue = false,
}: {
    value: unknown;
    name: string;
    functionName: string;
    defaultValue?: boolean | undefined;
}): boolean {
    return readOptionalBoolean({ value, name, functionName }) ?? defaultValue;
}

/**
 * @param name - Option name used in the error.
 * @returns The boolean, or `undefined` when the caller omitted it.
 * @throws {@link TypeError} When `value` is provided and is not a boolean.
 */
function readOptionalBoolean({
    value,
    name,
    functionName,
}: {
    value: unknown;
    name: string;
    functionName: string;
}): boolean | undefined {
    if (value === undefined) return undefined;
    if (typeof value !== "boolean") {
        throw new TypeError(
            formatExpectedError(functionName, name, "a boolean", value),
        );
    }

    return value;
}

/**
 * @param name - Option name used in the error.
 * @returns The strings, or an empty array when the caller omitted the list.
 * @throws {@link TypeError} When `value` is not an array of strings.
 */
function readStringArray({
    value,
    name,
    functionName,
}: {
    value: unknown;
    name: string;
    functionName: string;
}): readonly string[] {
    if (value === undefined) return [];
    if (!Array.isArray(value)) {
        throw new TypeError(
            formatExpectedError(
                functionName,
                name,
                "an array of strings",
                value,
            ),
        );
    }

    for (let index = 0; index < value.length; index += 1) {
        const entry = value[index];

        if (typeof entry !== "string") {
            throw new TypeError(
                formatExpectedError(
                    functionName,
                    `${name}[${index}]`,
                    "a string",
                    entry,
                ),
            );
        }
    }

    return value;
}

/**
 * Records `word` on one side, or ignores an empty or duplicate word.
 *
 * The built-in lists never clash with each other, so a clash always comes
 * from the custom list being added, and the error names that list and the
 * word as the caller wrote it.
 *
 * @param token - The word as the caller wrote it, for the error.
 * @param word - Already trimmed and folded.
 * @param clashesWithEnglish - Whether the English fold of `token` is in the other side's English list.
 * @param bucket - The set that will be matched with this fold.
 * @throws {@link RangeError} When `word` is already on the other side, or `clashesWithEnglish` is set.
 */
function addWord({
    side,
    token,
    word,
    clashesWithEnglish,
    bucket,
    truthySeen,
    falsySeen,
    functionName,
    pathPrefix,
}: {
    side: "truthy" | "falsy";
    token: string;
    word: string;
    clashesWithEnglish: boolean;
    bucket: Set<string>;
    truthySeen: Set<string>;
    falsySeen: Set<string>;
    functionName: string;
    pathPrefix: string;
}): void {
    if (word.length === 0) return;

    const sameSide = side === "truthy" ? truthySeen : falsySeen;
    const otherSide = side === "truthy" ? falsySeen : truthySeen;

    // The clash check comes before the duplicate skip: two spellings can share
    // a locale fold while only one of them clashes in the English fold.
    if (clashesWithEnglish || otherSide.has(word)) {
        const otherName = side === "truthy" ? "falsy" : "truthy";

        throw new RangeError(
            `${functionName}: expected "${optionPath(pathPrefix, `${side}Words`)}" not to contain a ${otherName} word, but received ${JSON.stringify(token)}.`,
        );
    }

    if (sameSide.has(word)) return;

    sameSide.add(word);
    bucket.add(word);
}

/** The dotted path of option `name` under `pathPrefix`, for error messages. */
function optionPath(pathPrefix: string, name: string): string {
    return pathPrefix === "" ? name : `${pathPrefix}.${name}`;
}

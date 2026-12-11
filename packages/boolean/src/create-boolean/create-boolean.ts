import { all } from "../all/all.js";
import { allPass } from "../all-pass/all-pass.js";
import { any } from "../any/any.js";
import { anyPass } from "../any-pass/any-pass.js";
import { areEqual } from "../are-equal/are-equal.js";
import { countTrue } from "../count-true/count-true.js";
import { exactlyOne } from "../exactly-one/exactly-one.js";
import { exactlyOnePass } from "../exactly-one-pass/exactly-one-pass.js";
import { formatBoolean as formatBooleanRoot } from "../format-boolean/format-boolean.js";
import { getBooleanWords as getBooleanWordsRoot } from "../get-boolean-words/get-boolean-words.js";
import { implies } from "../implies/implies.js";
import { impliesPass } from "../implies-pass/implies-pass.js";
import { isBoolean } from "../is-boolean/is-boolean.js";
import { isFalsy } from "../is-falsy/is-falsy.js";
import { isMajorityTrue } from "../is-majority-true/is-majority-true.js";
import { isTruthy } from "../is-truthy/is-truthy.js";
import { listBooleanLocales } from "../list-boolean-locales/list-boolean-locales.js";
import { nand } from "../nand/nand.js";
import { negate } from "../negate/negate.js";
import { none } from "../none/none.js";
import { nonePass } from "../none-pass/none-pass.js";
import { nor } from "../nor/nor.js";
import { not } from "../not/not.js";
import { toggle } from "../toggle/toggle.js";
import { xnor } from "../xnor/xnor.js";
import { xor } from "../xor/xor.js";
import type {
    BooleanCapitalizationType,
    BooleanFormatStyleType,
    FormatBooleanInputType,
} from "../format-boolean/format-boolean.type.js";
import type {
    BooleanWordsType,
    GetBooleanWordsInputType,
} from "../get-boolean-words/get-boolean-words.type.js";
import { resolveFormatOptions } from "../utils/resolve-format-options.util.js";
import { formatExpectedError } from "@sgx4u/internal";

import {
    normalizeParseRequest,
    type NormalizedParseRequestType,
} from "../utils/normalize-parse-request.util.js";
import { readBooleanToken } from "../utils/read-boolean-token.util.js";
import {
    resolveParseSettings,
    type RawParseOptionsType,
    type ResolvedParseSettingsType,
} from "../utils/resolve-parse-settings.util.js";
import type {
    BooleanConfigType,
    BooleanInstanceType,
} from "./create-boolean.type.js";

/**
 * Returns every boolean function with `config` bound in as the defaults.
 *
 * A value on a single call replaces the stored one. Two instances do not
 * share arrays or option objects, and nothing is written to module state
 * or `globalThis`. The package functions stay on their own defaults.
 * `createBoolean` is not copied onto the instance. Validation runs now:
 * a bad option or an overlapping word throws before the instance is returned.
 *
 * Omitted config fields use `locale` `"en"`, empty custom word lists,
 * `wordListMode` `"extend"`, `caseSensitive` `false`, `trim` `true`,
 * `lenient` `false`, no `fallback`, `formatStyle` `"true-false"`, and
 * `formatCapitalization` `"lower"`.
 *
 * @throws {@link TypeError} When `config` is not an object, or an option has the wrong type.
 * @throws {@link RangeError} When a word in `truthyWords` or `falsyWords` is already on the other side after trim and case-folding. The message names that list and the word.
 * @example
 * createBoolean({ locale: "fr" }).parseBoolean("oui"); // true
 */
export function createBoolean<
    Config extends BooleanConfigType = BooleanConfigType,
>(config?: Config): BooleanInstanceType<Config> {
    if (
        config !== undefined &&
        (typeof config !== "object" || config === null || Array.isArray(config))
    ) {
        throw new TypeError(
            formatExpectedError("createBoolean", "config", "an object", config),
        );
    }

    const source: BooleanConfigType = config ?? {};
    // Only `undefined` takes the default: `null` must reach validation and throw.
    const locale = source.locale === undefined ? "en" : source.locale;
    const boundSettings = resolveParseSettings(
        {
            locale,
            truthyWords: source.truthyWords,
            falsyWords: source.falsyWords,
            wordListMode: source.wordListMode,
            caseSensitive: source.caseSensitive,
            trim: source.trim,
            lenient: source.lenient,
            fallback: source.fallback,
        },
        "createBoolean",
        "config",
    );
    resolveFormatOptions({
        style: source.formatStyle,
        locale,
        capitalization: source.formatCapitalization,
        functionName: "createBoolean",
        stylePath: "config.formatStyle",
        localePath: "config.locale",
        capitalizationPath: "config.formatCapitalization",
    });

    const boundFormatStyle: BooleanFormatStyleType =
        source.formatStyle ?? "true-false";
    const boundCapitalization: BooleanCapitalizationType =
        source.formatCapitalization ?? "lower";

    const boundOptions: RawParseOptionsType = {
        locale,
        truthyWords: [...(source.truthyWords ?? [])],
        falsyWords: [...(source.falsyWords ?? [])],
        wordListMode: source.wordListMode ?? "extend",
        caseSensitive: source.caseSensitive ?? false,
        trim: source.trim ?? true,
        lenient: source.lenient ?? false,
        fallback: source.fallback,
    };

    // The instance signatures depend on `Config`. The functions below return
    // the runtime values those signatures describe.
    const instance = {
        isBoolean,
        isTruthy,
        isFalsy,
        isParseableBoolean(valueOrInput: unknown): boolean {
            const { parsed } = readBoundParse({
                valueOrInput,
                boundOptions,
                boundSettings,
                functionName: "isParseableBoolean",
            });

            return parsed !== undefined;
        },
        parseBoolean(valueOrInput: unknown): boolean | undefined {
            const { parsed, settings } = readBoundParse({
                valueOrInput,
                boundOptions,
                boundSettings,
                functionName: "parseBoolean",
            });

            return parsed ?? settings.fallback;
        },
        getBooleanWords(input?: GetBooleanWordsInputType): BooleanWordsType {
            const isOptions =
                input === undefined ||
                (typeof input === "object" &&
                    input !== null &&
                    !Array.isArray(input));

            return getBooleanWordsRoot(
                isOptions && input?.locale === undefined
                    ? { ...input, locale }
                    : input,
            );
        },
        listBooleanLocales,
        formatBoolean(input: FormatBooleanInputType): string | undefined {
            if (
                typeof input !== "object" ||
                input === null ||
                Array.isArray(input)
            ) {
                return formatBooleanRoot(input);
            }

            return formatBooleanRoot({
                value: input.value,
                style: pickFormatOption({
                    input,
                    key: "style",
                    boundValue: boundFormatStyle,
                }),
                locale: pickFormatOption({
                    input,
                    key: "locale",
                    boundValue: locale,
                }),
                capitalization: pickFormatOption({
                    input,
                    key: "capitalization",
                    boundValue: boundCapitalization,
                }),
            });
        },
        not,
        toggle,
        all,
        any,
        none,
        nand,
        nor,
        xor,
        xnor,
        implies,
        exactlyOne,
        areEqual,
        countTrue,
        isMajorityTrue,
        allPass,
        anyPass,
        nonePass,
        negate,
        exactlyOnePass,
        impliesPass,
    } as BooleanInstanceType<Config>;
    return instance;
}

/**
 * Parses one value with the stored options, letting this call replace them.
 *
 * `fallback` stays on the settings so `parseBoolean` can apply it and
 * `isParseableBoolean` can ignore it.
 */
function readBoundParse({
    valueOrInput,
    boundOptions,
    boundSettings,
    functionName,
}: {
    valueOrInput: unknown;
    boundOptions: RawParseOptionsType;
    boundSettings: ResolvedParseSettingsType;
    functionName: string;
}): {
    parsed: boolean | undefined;
    settings: ResolvedParseSettingsType;
} {
    const request = normalizeParseRequest(valueOrInput);
    const settings =
        request.providedKeys.size === 0
            ? boundSettings
            : resolveParseSettings(
                  mergeParseOptions({ request, boundOptions }),
                  functionName,
                  "",
              );

    return {
        parsed: readBooleanToken({ value: request.value, settings }),
        settings,
    };
}

/**
 * Uses the stored format default unless this call set the field.
 *
 * `undefined` is treated as omitted so a hole does not clear the default.
 * Any other value is passed through, including a value the formatter rejects.
 */
function pickFormatOption<Value>({
    input,
    key,
    boundValue,
}: {
    input: FormatBooleanInputType;
    key: "style" | "locale" | "capitalization";
    boundValue: Value;
}): Value {
    if (!Object.hasOwn(input, key)) return boundValue;

    const value = input[key];
    if (value === undefined) return boundValue;

    return value as Value;
}

/**
 * Copies the stored options and lets keys on this call replace them.
 *
 * The stored object and its word arrays are not written to. A key whose
 * value is `undefined` is omitted, so a hole keeps the stored default.
 */
function mergeParseOptions({
    request,
    boundOptions,
}: {
    request: NormalizedParseRequestType;
    boundOptions: RawParseOptionsType;
}): RawParseOptionsType {
    const merged: RawParseOptionsType = { ...boundOptions };

    for (const key of request.providedKeys) {
        const value = request.options[key];
        if (value !== undefined) merged[key] = value;
    }

    return merged;
}

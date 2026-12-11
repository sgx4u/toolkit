import {
    defaultLocale,
    defaultMaxTokens,
    defaultOverlapTokens,
    openAIMaxTokens,
    openAIOverlapTokens,
} from "../constants/chunk-defaults.constants.js";
import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import type {
    ChunkArgumentsType,
    ChunkPresetType,
    CountTokensType,
} from "../chunk-text/chunk-text.type.js";
import { describeReceived, formatExpectedError } from "@sgx4u/internal";

/** Sizes and counters after presets and explicit fields are applied. */
export type ResolvedChunkOptionsType = {
    maxTokens: number;
    overlapTokens: number;
    countTokens: CountTokensType;
    locale: string;
    preset: ChunkPresetType;
    /** Public function name written into thrown errors. */
    functionName: string;
    /** Option path prefix, such as `options` or `config`. */
    optionPrefix: string;
};

/** Fields a factory or a call may set. `text` is ignored here. */
export type ChunkOptionLayerType = {
    maxTokens?: number;
    overlapTokens?: number;
    countTokens?: CountTokensType;
    locale?: string;
    preset?: ChunkPresetType;
};

/**
 * Resolves a call, optionally starting from factory defaults.
 *
 * The token budget is `maxTokens` on the call, then a `maxTokens` stored
 * on the factory, then the call's `preset`, then the factory's `preset`,
 * then 800. `overlapTokens` uses the same order, so a preset still
 * supplies the size that was not set explicitly. `countTokens` and
 * `locale` are the call, then the factory, then the package default.
 */
export function resolveChunkOptions(
    bound: ChunkOptionLayerType | undefined,
    call: ChunkArgumentsType | ChunkOptionLayerType,
    functionName: string,
    optionPrefix: string,
): ResolvedChunkOptionsType {
    const stored = bound ?? {};
    const callPreset = sizesForPreset(call.preset, functionName, optionPrefix);
    const storedPreset = sizesForPreset(
        stored.preset,
        functionName,
        optionPrefix,
    );

    return finalizeChunkOptions(
        {
            maxTokens: firstDefined(
                call.maxTokens,
                stored.maxTokens,
                callPreset?.maxTokens,
                storedPreset?.maxTokens,
                defaultMaxTokens,
            ),
            overlapTokens: firstDefined(
                call.overlapTokens,
                stored.overlapTokens,
                callPreset?.overlapTokens,
                storedPreset?.overlapTokens,
                defaultOverlapTokens,
            ),
            countTokens: readCountTokens(
                call.countTokens !== undefined
                    ? call.countTokens
                    : stored.countTokens,
                functionName,
                optionPrefix,
            ),
            locale: readLocale(
                call.locale !== undefined ? call.locale : stored.locale,
                functionName,
                optionPrefix,
            ),
            preset: call.preset ?? stored.preset ?? "default",
            functionName,
            optionPrefix,
        },
        functionName,
        optionPrefix,
    );
}

/**
 * Returns the size pair for `preset`, or `undefined` when it was omitted.
 *
 * @throws {TypeError} When `preset` is set and is not `"default"` or `"openai"`.
 */
function sizesForPreset(
    preset: ChunkPresetType | undefined,
    functionName: string,
    optionPrefix: string,
): { maxTokens: number; overlapTokens: number } | undefined {
    if (preset === undefined) {
        return undefined;
    }
    if (preset === "openai") {
        return {
            maxTokens: openAIMaxTokens,
            overlapTokens: openAIOverlapTokens,
        };
    }
    if (preset === "default") {
        return {
            maxTokens: defaultMaxTokens,
            overlapTokens: defaultOverlapTokens,
        };
    }
    throw new TypeError(
        formatExpectedError(
            functionName,
            `${optionPrefix}.preset`,
            '"default" or "openai"',
            preset,
        ),
    );
}

/** Returns the first argument that is not `undefined`. */
function firstDefined<ValueType>(
    first: ValueType | undefined,
    second: ValueType | undefined,
    third: ValueType | undefined,
    fourth: ValueType | undefined,
    fallback: ValueType,
): ValueType {
    if (first !== undefined) return first;
    if (second !== undefined) return second;
    if (third !== undefined) return third;
    if (fourth !== undefined) return fourth;
    return fallback;
}

/**
 * Returns `countTokens`, or the default counter when it is omitted.
 *
 * @throws {TypeError} When `countTokens` is set and is not a function.
 */
function readCountTokens(
    countTokens: ChunkOptionLayerType["countTokens"],
    functionName: string,
    optionPrefix: string,
): CountTokensType {
    if (countTokens === undefined) {
        return estimateTokenCount;
    }
    if (typeof countTokens !== "function") {
        throw new TypeError(
            formatExpectedError(
                functionName,
                `${optionPrefix}.countTokens`,
                "a function",
                countTokens,
            ),
        );
    }
    return countTokens;
}

/**
 * Returns `locale`, or `"en"` when it is omitted.
 *
 * @throws {TypeError} When `locale` is set and is not a string.
 */
function readLocale(
    locale: ChunkOptionLayerType["locale"],
    functionName: string,
    optionPrefix: string,
): string {
    if (locale === undefined) {
        return defaultLocale;
    }
    if (typeof locale !== "string") {
        throw new TypeError(
            formatExpectedError(
                functionName,
                `${optionPrefix}.locale`,
                "a string",
                locale,
            ),
        );
    }
    return locale;
}

/**
 * Reads `value` as a plain options object.
 *
 * @throws {TypeError} When `value` is not a non-null, non-array object.
 */
export function assertOptionsRecord(
    value: unknown,
    parameterName: string,
    functionName: string,
): void {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        throw new TypeError(
            formatExpectedError(
                functionName,
                parameterName,
                "an object",
                value,
            ),
        );
    }
}

/**
 * Checks sizes and wraps `countTokens`.
 *
 * @throws {RangeError} When `maxTokens` is not a positive integer, or `overlapTokens` is not an integer greater than or equal to 0 and less than `maxTokens`.
 * @throws {TypeError} When `countTokens` is not a function, or `locale` is not a string.
 * @throws {RangeError} When `locale` is not a tag `Intl.Segmenter` accepts.
 */
export function finalizeChunkOptions(
    options: ResolvedChunkOptionsType,
    functionName: string,
    optionPrefix: string,
): ResolvedChunkOptionsType {
    if (!isPositiveInteger(options.maxTokens)) {
        throw new RangeError(
            formatExpectedError(
                functionName,
                `${optionPrefix}.maxTokens`,
                "a positive integer",
                options.maxTokens,
            ),
        );
    }
    if (!Number.isInteger(options.overlapTokens) || options.overlapTokens < 0) {
        throw new RangeError(
            formatExpectedError(
                functionName,
                `${optionPrefix}.overlapTokens`,
                "an integer greater than or equal to 0",
                options.overlapTokens,
            ),
        );
    }
    if (options.overlapTokens >= options.maxTokens) {
        throw new RangeError(
            `${functionName}: expected "${optionPrefix}.overlapTokens" to be less than "${optionPrefix}.maxTokens" (${options.maxTokens}), but received ${options.overlapTokens}.`,
        );
    }
    assertLocale(options.locale, functionName, `${optionPrefix}.locale`);

    return {
        ...options,
        functionName,
        optionPrefix,
        countTokens: guardCountTokens(
            options.countTokens,
            functionName,
            `${optionPrefix}.countTokens`,
        ),
    };
}

function isPositiveInteger(value: number): boolean {
    return Number.isInteger(value) && value > 0;
}

export function assertLocale(
    locale: string,
    functionName: string,
    localePath: string,
): void {
    try {
        new Intl.Segmenter(locale, { granularity: "grapheme" });
    } catch (error) {
        throw new RangeError(
            formatExpectedError(
                functionName,
                localePath,
                "a valid locale tag",
                locale,
            ),
            { cause: error },
        );
    }
}

/**
 * Wraps `countTokens` so a bad return fails at the call that produced it.
 */
export function guardCountTokens(
    countTokens: CountTokensType,
    functionName: string,
    countTokensPath: string,
): CountTokensType {
    return (text: string): number => {
        const tokenCount = countTokens(text);
        if (
            typeof tokenCount !== "number" ||
            !Number.isFinite(tokenCount) ||
            tokenCount < 0
        ) {
            throw new RangeError(
                `${functionName}: expected "${countTokensPath}" to return a non-negative finite number, but received ${describeReceived(tokenCount)}.`,
            );
        }
        return tokenCount;
    };
}

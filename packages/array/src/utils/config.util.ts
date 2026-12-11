import type { ArrayConfigType } from "../types/config.type.js";
import type { EqualsType } from "../types/equals.type.js";
import { assertChoice, typeError } from "./errors.util.js";
import { assertConcurrency } from "./number.util.js";
import {
    assertLocaleType,
    createCollator,
    sortNullPlacements,
    sortSensitivities,
} from "./locale.util.js";

/**
 * Config stored on an instance after validation.
 *
 * Fields the caller omitted stay absent, so per-call values and the built-in
 * defaults still apply.
 */
export type ResolvedArrayConfigType = {
    readonly equals?: EqualsType<unknown>;
    readonly locale?: string | readonly string[];
    readonly numeric?: boolean;
    readonly sensitivity?: "base" | "accent" | "case" | "variant";
    readonly nulls?: "first" | "last";
    readonly random?: () => number;
    readonly concurrency?: number;
};

/**
 * Validates `config` once and returns a frozen copy.
 *
 * `undefined` is an empty config. A field the factory does not use is still
 * validated, so a bad value fails at creation on every factory. A field name
 * the config type does not know is ignored.
 *
 * @throws {@link TypeError} When `config` is not an object, or a field has the wrong type.
 * @throws {@link RangeError} When a field is the right type but not usable.
 */
export function resolveArrayConfig(
    config: ArrayConfigType | undefined,
    functionName: string,
): ResolvedArrayConfigType {
    if (config === undefined) return Object.freeze({});
    if (
        config === null ||
        typeof config !== "object" ||
        Array.isArray(config)
    ) {
        throw typeError({
            functionName: functionName,
            name: "config",
            requirement: "an object",
            received: config,
        });
    }

    const equals = readEquals(config.equals, functionName);
    const locale = readLocale(config.locale, functionName);
    const numeric = readBoolean({
        functionName,
        name: "config.numeric",
        value: config.numeric,
    });
    assertChoice({
        functionName: functionName,
        name: "config.sensitivity",
        value: config.sensitivity,
        choices: sortSensitivities,
    });
    assertChoice({
        functionName: functionName,
        name: "config.nulls",
        value: config.nulls,
        choices: sortNullPlacements,
    });
    const random = readRandom(config.random, functionName);
    const concurrency = assertConcurrency({
        functionName: functionName,
        name: "config.concurrency",
        value: config.concurrency,
    });

    const resolved: {
        equals?: EqualsType<unknown>;
        locale?: string | readonly string[];
        numeric?: boolean;
        sensitivity?: "base" | "accent" | "case" | "variant";
        nulls?: "first" | "last";
        random?: () => number;
        concurrency?: number;
    } = {};
    if (equals !== undefined) {
        resolved.equals = equals;
    }

    if (locale !== undefined) {
        resolved.locale = locale;
    }

    if (numeric !== undefined) {
        resolved.numeric = numeric;
    }

    if (config.sensitivity !== undefined) {
        resolved.sensitivity = config.sensitivity;
    }

    if (config.nulls !== undefined) {
        resolved.nulls = config.nulls;
    }

    if (random !== undefined) {
        resolved.random = random;
    }

    if (concurrency !== undefined) {
        resolved.concurrency = concurrency;
    }

    return Object.freeze(resolved);
}

/**
 * Copies config fields onto a callArguments object when the call omitted them.
 *
 * An explicit `undefined` counts as omitted, so it also receives the instance
 * default. This matches how the other toolkit factories merge their options.
 * `callArguments` inherits from the caller's object, so the field is defined,
 * not assigned: assigning would throw when that object is frozen.
 */
export function assignConfigDefaults({
    callArguments,
    config,
    fields,
}: {
    callArguments: Record<string, unknown>;
    config: ResolvedArrayConfigType;
    fields: readonly (keyof ResolvedArrayConfigType)[];
}): void {
    for (const field of fields) {
        if (callArguments[field] === undefined && config[field] !== undefined) {
            Object.defineProperty(callArguments, field, {
                value: config[field],
                enumerable: true,
            });
        }
    }
}

/**
 * @returns The comparer, or `undefined` when it was omitted.
 */
function readEquals(
    equals: unknown,
    functionName: string,
): EqualsType<unknown> | undefined {
    if (equals === undefined) return undefined;
    if (typeof equals !== "function") {
        throw typeError({
            functionName: functionName,
            name: "config.equals",
            requirement: "a function",
            received: equals,
        });
    }

    return equals as EqualsType<unknown>;
}

/**
 * @returns A string, a frozen copy of a tag list, or `undefined`.
 */
function readLocale(
    locale: unknown,
    functionName: string,
): string | readonly string[] | undefined {
    if (locale === undefined) return undefined;

    assertLocaleType(
        locale as string | readonly string[],
        functionName,
        "config.locale",
    );
    // Built once per factory, so it skips the sort cache, which would add
    // its code to the combinatorics entry.
    createCollator({
        functionName: functionName,
        name: "config.locale",
        locale: locale as string | readonly string[],
        numeric: false,
        sensitivity: "variant",
    });
    if (typeof locale === "string") return locale;

    return Object.freeze([...(locale as readonly string[])]);
}

/**
 * @returns The boolean, or `undefined` when it was omitted.
 */
function readBoolean({
    functionName,
    name,
    value,
}: {
    functionName: string;
    name: string;
    value: unknown;
}): boolean | undefined {
    if (value === undefined) return undefined;
    if (typeof value !== "boolean") {
        throw typeError({
            functionName: functionName,
            name,
            requirement: "a boolean",
            received: value,
        });
    }

    return value;
}

/**
 * @returns The function, or `undefined` when it was omitted.
 */
function readRandom(
    random: unknown,
    functionName: string,
): (() => number) | undefined {
    if (random === undefined) return undefined;
    if (typeof random !== "function") {
        throw typeError({
            functionName: functionName,
            name: "config.random",
            requirement: "a function",
            received: random,
        });
    }

    return random as () => number;
}

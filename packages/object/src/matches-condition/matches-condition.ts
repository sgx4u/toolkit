import { maxDepth } from "../constants/limit.constant.js";
import { isEqual } from "../is-equal/is-equal.js";
import { isPlainObject } from "../is-plain-object/is-plain-object.js";
import { parseObjectPath } from "../parse-object-path/parse-object-path.js";
import { readPath } from "../utils/read-path.util.js";
import type { MatchesConditionArgumentsType } from "./matches-condition.type.js";

/**
 * Says whether an object meets a condition written as plain data, such as a saved rule or filter.
 *
 * Every key of the condition must hold. A key is a path such as `"user.age"`, or `$and`, `$or` or
 * `$not`. A path holds either a value it has to equal or an object of operators: `$eq`, `$ne`,
 * `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin`, `$exists`, `$contains`, `$startsWith` and
 * `$endsWith`. An empty condition gives `true`.
 *
 * A path follows own properties only. A missing path meets `$ne`, `$nin` and `$exists: false`, and
 * nothing else; `null` is a value of its own. The order operators compare two numbers, two texts
 * (by UTF-16 code units) or two `Date` values, and give `false` for any other pair. Text tests are
 * case-sensitive. There is no regular expression operator, and no code in a condition is run.
 *
 * Returns `undefined` when the condition is not valid, whatever the object holds: an unknown
 * operator, operators mixed with other keys, an operand of the wrong kind, `undefined` as the value
 * of a path or of any operator or as an item of `$in` or `$nin`, `NaN` or an invalid `Date` as an
 * operand of an order operator, an empty path, a condition that contains itself, or one nested
 * deeper than 500 levels. `undefined` is falsy, so check for it before you negate the result.
 *
 * @example
 * matchesCondition({
 *     object: { plan: "pro", user: { age: 30 }, tags: ["beta"] },
 *     condition: { plan: { $in: ["pro", "team"] }, "user.age": { $gte: 18 }, tags: { $contains: "beta" } },
 * });
 * // true
 *
 * @example
 * matchesCondition({ object: { age: 30 }, condition: { age: { $above: 18 } } });
 * // undefined
 *
 * @see {@link isMatch}
 * @see {@link getPath}
 */
export function matchesCondition({
    object,
    condition,
}: MatchesConditionArgumentsType): boolean | undefined {
    const open = new Set<unknown>();
    // A rule used in several places is checked once.
    const checked = new Map<unknown, boolean | undefined>();

    return meets(condition);

    /** Says whether the object meets one condition, or `undefined` when it is not valid. */
    function meets(rule: unknown): boolean | undefined {
        if (!isPlainObject(rule)) return undefined;
        if (checked.has(rule)) return checked.get(rule);
        if (open.has(rule) || open.size >= maxDepth) return undefined;

        open.add(rule);
        const results = Object.entries(rule).map(([key, expected]) => {
            if (key === "$and") return meetsList(expected, false);
            if (key === "$or") return meetsList(expected, true);
            if (key === "$not") return negate(meets(expected));
            if (key.startsWith("$")) return undefined;

            return meetsField(object, key, expected);
        });
        open.delete(rule);
        const result = combine(results, false);
        checked.set(rule, result);

        return result;
    }

    /** Checks the conditions of `$and` or `$or`. */
    function meetsList(rules: unknown, isAny: boolean): boolean | undefined {
        if (!Array.isArray(rules)) return undefined;

        return combine(rules.map(meets), isAny);
    }
}

/** Turns a result around, and leaves an invalid one as it is. */
function negate(result: boolean | undefined): boolean | undefined {
    return result === undefined ? undefined : !result;
}

/** Checks what a condition says about the value at one path. */
function meetsField(
    object: unknown,
    path: string,
    expected: unknown,
): boolean | undefined {
    if (parseObjectPath(path).length === 0) return undefined;

    const keys = isPlainObject(expected) ? Object.keys(expected) : [];
    const isOperators = keys.some((key) => key.startsWith("$"));
    const tests: [string, unknown][] = isOperators
        ? Object.entries(expected as object)
        : [["$eq", expected]];
    const { found, value } = readPath(object, path);

    return combine(
        tests.map(([operator, operand]) =>
            applyOperator(operator, operand, found, value),
        ),
        false,
    );
}

/**
 * Joins results with "or" when `isAny`, else with "and". One invalid result makes the whole
 * invalid, so every part is checked.
 */
function combine(
    results: (boolean | undefined)[],
    isAny: boolean,
): boolean | undefined {
    if (results.includes(undefined)) return undefined;

    return isAny ? results.includes(true) : !results.includes(false);
}

/** Applies one operator, or gives `undefined` for an unknown operator or a wrong operand. */
function applyOperator(
    operator: string,
    operand: unknown,
    found: boolean,
    value: unknown,
): boolean | undefined {
    // A missing path reads as `undefined`, which is never an operand below, so it equals none.
    if (operand === undefined) return undefined;

    const isEqualTo = (item: unknown): boolean =>
        isEqual({ first: value, second: item });

    switch (operator) {
        case "$eq":
            return isEqualTo(operand);
        case "$ne":
            return !isEqualTo(operand);
        case "$gt":
            return compare(value, operand, (order) => order > 0);
        case "$gte":
            return compare(value, operand, (order) => order >= 0);
        case "$lt":
            return compare(value, operand, (order) => order < 0);
        case "$lte":
            return compare(value, operand, (order) => order <= 0);
        case "$in":
        case "$nin":
            if (!Array.isArray(operand) || operand.includes(undefined)) {
                return undefined;
            }

            return operand.some(isEqualTo) === (operator === "$in");
        case "$exists":
            return typeof operand === "boolean" ? found === operand : undefined;
        case "$contains":
            if (Array.isArray(value)) {
                return value.some((item) =>
                    isEqual({ first: item, second: operand }),
                );
            }

            return (
                typeof value === "string" &&
                typeof operand === "string" &&
                value.includes(operand)
            );
        case "$startsWith":
        case "$endsWith":
            if (typeof operand !== "string") return undefined;
            if (typeof value !== "string") return false;

            return operator === "$startsWith"
                ? value.startsWith(operand)
                : value.endsWith(operand);
        default:
            return undefined;
    }
}

/**
 * Compares a value with the operand of an order operator. Gives `undefined` for an operand that has
 * no order, and `false` for a value of another kind.
 */
function compare(
    value: unknown,
    operand: unknown,
    accept: (order: number) => boolean,
): boolean | undefined {
    const limit = toSortable(operand);
    if (limit === undefined) return undefined;

    const actual = toSortable(value);
    if (actual === undefined || typeof value !== typeof operand) return false;

    return accept(actual < limit ? -1 : actual > limit ? 1 : 0);
}

/** Gives the number or text a value is ordered by, or `undefined` when it has no order. */
function toSortable(value: unknown): number | string | undefined {
    if (typeof value === "string") return value;

    const number = value instanceof Date ? value.getTime() : value;

    return typeof number === "number" && !Number.isNaN(number)
        ? number
        : undefined;
}

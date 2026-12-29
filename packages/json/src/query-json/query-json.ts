import { maximumDepth } from "../constants/depth.constant.js";
import { formatJsonPointer } from "../format-json-pointer/format-json-pointer.js";
import { isObjectValue, listKeys } from "../utils/json-data.util.js";
import { missing } from "../utils/json-pointer.util.js";
import type {
    QueryJsonArgumentsType,
    QueryJsonMatchType,
} from "./query-json.type.js";

/** The most steps one query may take, so that no query runs for long. */
const maximumSteps = 5_000_000;

type SelectorType =
    | { kind: "name"; name: string }
    | { kind: "index"; index: number }
    | { kind: "wildcard" }
    | {
          kind: "slice";
          start: number | undefined;
          end: number | undefined;
          step: number;
      }
    | { kind: "filter"; expression: ExpressionType };

type SegmentType = {
    isDescendant: boolean;
    selectors: SelectorType[];
    /** Spaces just inside the brackets, which a compared query may not have. */
    isSpaced?: boolean;
};

type PathType = { isRoot: boolean; segments: SegmentType[] };

type ComparableType =
    | { kind: "literal"; value: unknown }
    | { kind: "query"; path: PathType }
    | { kind: "count" | "value"; path: PathType }
    | { kind: "length"; argument: ComparableType };

type ExpressionType =
    | { kind: "or" | "and"; parts: ExpressionType[] }
    | { kind: "not"; part: ExpressionType }
    | { kind: "exists"; path: PathType }
    | {
          kind: "compare";
          operator: string;
          left: ComparableType;
          right: ComparableType;
      };

/** The path text and how far it has been read. */
type SourceType = { text: string; index: number; depth: number };

/** The document and the work that is left. */
type RunType = { root: unknown; stepsLeft: number };

/**
 * Returns every value a JSONPath query selects in a document, with its pointer.
 *
 * It reads RFC 9535 without the functions `match` and `search`: the root `$`,
 * child and `..` descendant segments, names, `*`, indexes, `start:end:step`
 * slices, filters `?` with `@` and `$`, the operators `==`, `!=`, `<`, `<=`,
 * `>`, `>=`, `&&`, `||` and `!`, parentheses, and the functions `length`,
 * `count` and `value`. Nothing in a path is run as code, and a path takes no
 * regular expression.
 *
 * Results come in the order RFC 9535 gives, and a value selected twice is
 * listed twice. Only own keys are read, and `__proto__` and `undefined`
 * properties are not there. No match returns `[]`. A path that is not in the
 * supported form returns `undefined`, and so does a compared value that nests
 * deeper than 500, or a path that nests too deep: more than about 500
 * parentheses or function calls, or 250 filters, inside each other. So does a
 * query that takes more than 5,000,000 steps, each a value looked at or
 * compared: a `..` search takes about three for each value of the document. A
 * selected key of more than 100 characters counts as one step a character.
 *
 * @example
 * const document = { items: [{ name: "pen", price: 2 }, { name: "bag", price: 30 }] };
 * queryJson({ document, path: "$.items[?@.price < 10].name" }); // [{ value: "pen", pointer: "/items/0/name" }]
 * queryJson({ document, path: "$..price" }); // [{ value: 2, pointer: "/items/0/price" }, { value: 30, pointer: "/items/1/price" }]
 * queryJson({ document, path: "$.items[5]" }); // []
 * queryJson({ document, path: "items" }); // undefined
 * @see {@link getJsonPointerValue}
 */
export function queryJson({
    document,
    path,
}: QueryJsonArgumentsType): QueryJsonMatchType[] | undefined {
    try {
        const query = parsePath(path);
        const run: RunType = { root: document, stepsLeft: maximumSteps };

        return runSegments(run, query.segments, {
            value: document,
            pointer: "",
        });
    } catch {
        return undefined;
    }
}

/** Reads a whole path, which starts with `$`. */
function parsePath(text: string): PathType {
    const source: SourceType = { text, index: 0, depth: 0 };
    if (!take(source, "$")) fail();

    const segments = parseSegments(source);
    if (source.index !== text.length) fail();

    return { isRoot: true, segments };
}

/** Reads `text` when it comes next. */
function take(source: SourceType, text: string): boolean {
    const isNext = source.text.startsWith(text, source.index);
    if (isNext) source.index += text.length;

    return isNext;
}

/** Ends the query, which `queryJson` turns into `undefined`. */
function fail(): never {
    throw new RangeError("unsupported query");
}

/** Reads the segments that follow `$` or `@`. */
function parseSegments(source: SourceType): SegmentType[] {
    const segments: SegmentType[] = [];
    for (;;) {
        const before = source.index;
        skipSpaces(source);
        if (take(source, "..")) {
            const selectors =
                source.text[source.index] === "["
                    ? parseBracket(source)
                    : [parseShorthand(source)];
            segments.push({ isDescendant: true, selectors });
        } else if (take(source, ".")) {
            const selectors = [parseShorthand(source)];
            segments.push({ isDescendant: false, selectors });
        } else if (source.text[source.index] === "[") {
            const open = source.index;
            const selectors = parseBracket(source);
            const inner = source.text.slice(open + 1, source.index - 1);
            const isSpaced = inner !== inner.trim();
            segments.push({ isDescendant: false, selectors, isSpaced });
        } else {
            source.index = before;
            return segments;
        }
    }
}

/** Skips the white space a path may hold. */
function skipSpaces(source: SourceType): void {
    match(source, /[ \t\r\n]*/y);
}

/** Reads the selectors between `[` and `]`. */
function parseBracket(source: SourceType): SelectorType[] {
    const selectors: SelectorType[] = [];
    take(source, "[");
    do {
        skipSpaces(source);
        selectors.push(parseSelector(source));
        skipSpaces(source);
    } while (take(source, ","));

    if (!take(source, "]")) fail();

    return selectors;
}

/** Reads `*` or a name written without brackets. */
function parseShorthand(source: SourceType): SelectorType {
    if (take(source, "*")) return { kind: "wildcard" };

    const name = match(
        source,
        /(?:[A-Za-z_]|[^\0-\x7F\uD800-\uDFFF]|[\uD800-\uDBFF][\uDC00-\uDFFF])(?:\w|[^\0-\x7F\uD800-\uDFFF]|[\uD800-\uDBFF][\uDC00-\uDFFF])*/y,
    );
    if (name === undefined) fail();

    return { kind: "name", name };
}

/** Reads one selector inside brackets. */
function parseSelector(source: SourceType): SelectorType {
    if (take(source, "*")) return { kind: "wildcard" };

    if (take(source, "?")) {
        skipSpaces(source);
        return { kind: "filter", expression: parseOr(source) };
    }

    const name = parseString(source);
    if (name !== undefined) return { kind: "name", name };

    const start = parseInteger(source);
    skipSpaces(source);
    if (!take(source, ":")) {
        if (start === undefined) fail();

        return { kind: "index", index: start };
    }

    skipSpaces(source);
    const end = parseInteger(source);
    skipSpaces(source);
    let step: number | undefined;
    if (take(source, ":")) {
        skipSpaces(source);
        step = parseInteger(source);
    }

    return { kind: "slice", start, end, step: step ?? 1 };
}

/** Reads a filter expression of `||`, the loosest operator. */
function parseOr(source: SourceType): ExpressionType {
    const parts = [parseAnd(source)];
    while (takeOperator(source, "||")) parts.push(parseAnd(source));

    return parts.length === 1 ? parts[0]! : { kind: "or", parts };
}

/** Reads a quoted string, when one starts here. */
function parseString(source: SourceType): string | undefined {
    const quote = source.text[source.index];
    if (quote !== '"' && quote !== "'") return undefined;

    source.index += 1;
    let result = "";
    for (;;) {
        const plain = match(
            source,
            quote === '"' ? /[ !#-[\]-\uFFFF]+/y : /[ -&(-[\]-\uFFFF]+/y,
        );
        result += plain ?? "";
        if (take(source, quote)) {
            // RFC 9535 allows no half of a surrogate pair.
            if (/\p{Surrogate}/u.test(result)) fail();

            return result;
        }

        const escape = match(source, /\\(?:u[\dA-Fa-f]{4}|[bfnrt/\\"'])/y);
        const other = quote === '"' ? "\\'" : '\\"';
        if (escape === undefined || escape === other) fail();

        result +=
            escape === "\\'" ? "'" : (JSON.parse(`"${escape}"`) as string);
    }
}

/** Reads an index or a part of a slice, when there is one. */
function parseInteger(source: SourceType): number | undefined {
    const text = match(source, /-?\d+/y);
    if (text === undefined) return undefined;

    const value = Number(text);
    if (!/^(0|-?[1-9]\d*)$/.test(text) || !Number.isSafeInteger(value)) fail();

    return value;
}

/** Reads a filter expression of `&&`. */
function parseAnd(source: SourceType): ExpressionType {
    const parts = [parseBasic(source)];
    while (takeOperator(source, "&&")) parts.push(parseBasic(source));

    return parts.length === 1 ? parts[0]! : { kind: "and", parts };
}

/** Reads parentheses, a test or a comparison. */
function parseBasic(source: SourceType): ExpressionType {
    const isNegated = take(source, "!");
    if (isNegated) skipSpaces(source);

    if (take(source, "(")) {
        goDeeper(source);
        skipSpaces(source);
        const inner = parseOr(source);
        skipSpaces(source);
        if (!take(source, ")")) fail();

        source.depth -= 1;
        return isNegated ? { kind: "not", part: inner } : inner;
    }

    goDeeper(source);
    const left = parseComparable(source);
    source.depth -= 1;
    const before = source.index;
    skipSpaces(source);
    const operator = match(source, /==|!=|<=|>=|<|>/y);
    if (operator === undefined || isNegated) {
        // Only a query can stand alone. An operator after `!` is left unread, and
        // no path goes on with one.
        if (left.kind !== "query") fail();

        source.index = before;
        const test: ExpressionType = { kind: "exists", path: left.path };

        return isNegated ? { kind: "not", part: test } : test;
    }

    skipSpaces(source);
    const right = parseComparable(source);
    if (!isCompared(left) || !isCompared(right)) fail();

    return { kind: "compare", operator, left, right };
}

/** Reads a literal, a query or a function call. */
function parseComparable(source: SourceType): ComparableType {
    const text = parseString(source);
    if (text !== undefined) return { kind: "literal", value: text };

    const root = source.text[source.index];
    if (root === "@" || root === "$") {
        source.index += 1;
        goDeeper(source);
        const segments = parseSegments(source);
        source.depth -= 1;
        return { kind: "query", path: { isRoot: root === "$", segments } };
    }

    const number = match(source, /-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/y);
    if (number !== undefined) {
        return { kind: "literal", value: Number(number) };
    }

    const word = match(source, /[a-z]+/y);
    if (word === "true" || word === "false" || word === "null") {
        return { kind: "literal", value: JSON.parse(word) as unknown };
    }

    return parseCall(source, word);
}

/** Reads the argument of `length`, `count` or `value`. */
function parseCall(
    source: SourceType,
    name: string | undefined,
): ComparableType {
    const isKnown = name === "length" || name === "count" || name === "value";
    if (!isKnown || !take(source, "(")) fail();

    goDeeper(source);
    skipSpaces(source);
    const argument = parseComparable(source);
    skipSpaces(source);
    if (!take(source, ")")) fail();

    source.depth -= 1;
    if (name === "length") {
        if (!isSingle(argument)) fail();

        return { kind: "length", argument };
    }

    if (argument.kind !== "query") fail();

    return { kind: name, path: argument.path };
}

/** Reports whether a comparable gives at most one value. */
function isSingle(comparable: ComparableType): boolean {
    if (comparable.kind !== "query") return true;

    return comparable.path.segments.every(
        ({ isDescendant, selectors }) =>
            !isDescendant &&
            selectors.length === 1 &&
            (selectors[0]!.kind === "name" || selectors[0]!.kind === "index"),
    );
}

/** Counts one more level of nesting, up to the limit. */
function goDeeper(source: SourceType): void {
    source.depth += 1;
    if (source.depth > maximumDepth) fail();
}

/** Reports whether a comparable may stand on one side of an operator. */
function isCompared(comparable: ComparableType): boolean {
    if (!isSingle(comparable)) return false;
    if (comparable.kind !== "query") return true;

    return comparable.path.segments.every(({ isSpaced }) => !isSpaced);
}

/** Reads an operator, when it comes next, and the spaces around it. */
function takeOperator(source: SourceType, operator: string): boolean {
    skipSpaces(source);
    const isNext = take(source, operator);
    skipSpaces(source);

    return isNext;
}

/** Reads what a sticky pattern matches here. */
function match(source: SourceType, pattern: RegExp): string | undefined {
    pattern.lastIndex = source.index;
    const found = pattern.exec(source.text)?.[0];
    if (found !== undefined) source.index += found.length;

    return found;
}

/** Applies each segment to the values the one before it selected. */
function runSegments(
    run: RunType,
    segments: SegmentType[],
    start: QueryJsonMatchType,
): QueryJsonMatchType[] {
    let matches = [start];
    for (const { isDescendant, selectors } of segments) {
        const next: QueryJsonMatchType[] = [];
        for (const found of matches) {
            const nodes = isDescendant ? listDescendants(run, found) : [found];
            for (const node of nodes) {
                for (const selector of selectors) {
                    select(run, selector, node, next);
                }
            }
        }

        matches = next;
    }

    return matches;
}

/** Lists a value and everything inside it, each before what it holds. */
function listDescendants(
    run: RunType,
    start: QueryJsonMatchType,
): QueryJsonMatchType[] {
    const result: QueryJsonMatchType[] = [];
    // A stack of its own, so that no nesting is too deep.
    const stack = [start];
    while (stack.length > 0) {
        const node = stack.pop()!;
        result.push(node);
        const children = listChildren(run, node);
        for (let index = children.length - 1; index >= 0; index -= 1) {
            stack.push(children[index]!);
        }
    }

    return result;
}

/** Lists the items or properties of a value. */
function listChildren(
    run: RunType,
    node: QueryJsonMatchType,
): QueryJsonMatchType[] {
    spend(run);
    const { value } = node;
    if (Array.isArray(value)) {
        spend(run, value.length);
        return value.map((_item, index) => childOf(run, node, value, index));
    }

    if (!isObjectValue(value)) return [];

    const keys = listKeys(value);
    spend(run, keys.length);

    return keys.map((key) => childOf(run, node, value, key));
}

/** Takes work from the budget. */
function spend(run: RunType, steps = 1): void {
    run.stepsLeft -= steps;
    if (run.stepsLeft < 0) fail();
}

/** Returns the match of one item or property. */
function childOf(
    run: RunType,
    parent: QueryJsonMatchType,
    container: unknown,
    key: string | number,
): QueryJsonMatchType {
    // A number needs no escape, and skipping it saves time on long arrays.
    const pointer =
        typeof key === "number"
            ? `${parent.pointer}/${key}`
            : parent.pointer + formatJsonPointer([key]);
    // Writing a long key into a pointer takes memory, so it counts as work.
    if (typeof key === "string" && key.length > 100) spend(run, key.length);

    return {
        value: (container as Record<string | number, unknown>)[key],
        pointer,
    };
}

/** Adds what one selector picks from a value. */
function select(
    run: RunType,
    selector: SelectorType,
    node: QueryJsonMatchType,
    result: QueryJsonMatchType[],
): void {
    spend(run);
    const { value } = node;
    if (selector.kind === "name") {
        const { name } = selector;
        if (
            isObjectValue(value) &&
            name !== "__proto__" &&
            Object.hasOwn(value, name) &&
            value[name] !== undefined
        ) {
            result.push(childOf(run, node, value, name));
        }
    } else if (selector.kind === "index") {
        if (!Array.isArray(value)) return;

        const { index } = selector;
        const place = index < 0 ? value.length + index : index;
        if (place >= 0 && place < value.length) {
            result.push(childOf(run, node, value, place));
        }
    } else if (selector.kind === "slice") {
        selectSlice(run, selector, node, result);
    } else {
        for (const child of listChildren(run, node)) {
            if (
                selector.kind === "wildcard" ||
                isTrue(run, selector.expression, child)
            ) {
                result.push(child);
            }
        }
    }
}

/** Adds the items of an array that a slice names. */
function selectSlice(
    run: RunType,
    { start, end, step }: Extract<SelectorType, { kind: "slice" }>,
    node: QueryJsonMatchType,
    result: QueryJsonMatchType[],
): void {
    const { value } = node;
    if (!Array.isArray(value) || step === 0) return;

    const { length } = value;
    const place = (index: number) => (index < 0 ? length + index : index);
    const clamp = (index: number, low: number, high: number) =>
        Math.min(Math.max(index, low), high);
    const isForward = step > 0;
    const low = isForward ? 0 : -1;
    const high = isForward ? length : length - 1;
    const from =
        start === undefined
            ? isForward
                ? 0
                : length - 1
            : clamp(place(start), low, high);
    const to =
        end === undefined
            ? isForward
                ? length
                : -1
            : clamp(place(end), low, high);
    for (let index = from; isForward ? index < to : index > to; index += step) {
        spend(run);
        result.push(childOf(run, node, value, index));
    }
}

/** Reports whether a filter expression holds for one value. */
function isTrue(
    run: RunType,
    expression: ExpressionType,
    node: QueryJsonMatchType,
): boolean {
    spend(run);
    switch (expression.kind) {
        case "or":
            return expression.parts.some((part) => isTrue(run, part, node));
        case "and":
            return expression.parts.every((part) => isTrue(run, part, node));
        case "not":
            return !isTrue(run, expression.part, node);
        case "exists":
            return runQuery(run, expression.path, node).length > 0;
        case "compare":
            return isHeld(
                run,
                expression.operator,
                readComparable(run, expression.left, node),
                readComparable(run, expression.right, node),
            );
    }
}

/** Runs a query of a filter, from `$` or from the current value. */
function runQuery(
    run: RunType,
    path: PathType,
    node: QueryJsonMatchType,
): QueryJsonMatchType[] {
    const start = path.isRoot ? { value: run.root, pointer: "" } : node;

    return runSegments(run, path.segments, start);
}

/** Returns the value of one side of a comparison, or `missing`. */
function readComparable(
    run: RunType,
    comparable: ComparableType,
    node: QueryJsonMatchType,
): unknown {
    switch (comparable.kind) {
        case "literal":
            return comparable.value;
        case "count":
            return runQuery(run, comparable.path, node).length;
        case "length":
            return measure(run, readComparable(run, comparable.argument, node));
        default: {
            const found = runQuery(run, comparable.path, node);

            return found.length === 1 ? found[0]!.value : missing;
        }
    }
}

/** Returns the length of a text in characters, or of a list or an object. */
function measure(run: RunType, value: unknown): unknown {
    if (typeof value === "string") {
        spend(run, value.length);
        let count = 0;
        for (const _character of value) count += 1;

        return count;
    }

    if (Array.isArray(value)) return value.length;
    if (!isObjectValue(value)) return missing;

    const { length } = listKeys(value);
    spend(run, length);

    return length;
}

/** Applies a comparison operator. */
function isHeld(
    run: RunType,
    operator: string,
    left: unknown,
    right: unknown,
): boolean {
    switch (operator) {
        case "==":
            return isSame(run, left, right, 0);
        case "!=":
            return !isSame(run, left, right, 0);
        case "<":
            return isLess(run, left, right);
        case ">":
            return isLess(run, right, left);
        case "<=":
            return isLess(run, left, right) || isSame(run, left, right, 0);
        default:
            return isLess(run, right, left) || isSame(run, left, right, 0);
    }
}

/** Compares two JSON values, and counts the work. */
function isSame(
    run: RunType,
    first: unknown,
    second: unknown,
    depth: number,
): boolean {
    spend(run);
    if (typeof first === "string" && typeof second === "string") {
        spend(run, Math.min(first.length, second.length));
    }

    if (first === second) return true;

    const isArray = Array.isArray(first);
    const isPair = isArray
        ? Array.isArray(second)
        : isObjectValue(first) && isObjectValue(second);
    if (!isPair) return false;
    if (depth >= maximumDepth) fail();

    const source = first as Record<string, unknown>;
    const other = second as Record<string, unknown>;
    const keys = isArray ? Object.keys(source) : listKeys(source);
    const count = isArray ? Object.keys(other).length : listKeys(other).length;
    spend(run, keys.length + count);

    return (
        keys.length === count &&
        keys.every((key) => isSame(run, source[key], other[key], depth + 1))
    );
}

/** Orders two numbers, or two texts by their Unicode code points. */
function isLess(run: RunType, first: unknown, second: unknown): boolean {
    if (typeof first === "number" && typeof second === "number") {
        return first < second;
    }

    if (typeof first !== "string" || typeof second !== "string") return false;

    spend(run, Math.min(first.length, second.length));
    let index = 0;
    while (index < first.length && first[index] === second[index]) index += 1;

    if (index === first.length) return index < second.length;
    if (index === second.length) return false;

    return first.codePointAt(index)! < second.codePointAt(index)!;
}

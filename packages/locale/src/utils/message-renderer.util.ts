import { multiplyDecimal } from "./multiply-decimal.util.js";
import { readMessage } from "./message-parser.util.js";
import { assertLocale, assertTimeZone } from "./assert-locale.util.js";
import {
    getDateTimeFormat,
    getNumberFormat,
    getPluralRules,
    hasFiller,
} from "./intl-formatters.util.js";
import type {
    MessageBranchType,
    MessageNodeType,
} from "../types/message-node.type.js";

/** What one render needs. */
export type RenderArgumentsType = {
    /** The public function, named in errors. */
    functionName: string;
    message: string | readonly MessageNodeType[];
    locale: string;
    values: Readonly<Record<string, unknown>> | undefined;
    tags: Readonly<Record<string, (children: never) => unknown>> | undefined;
    timeZone: string | undefined;
    /** `true` hands a tag handler its children as one text. */
    isTextOnly: boolean;
};

type PluralNodeType = Extract<MessageNodeType, { type: "plural" }>;

/** Turns a message into its parts: text, and what the values and tags give. */
export function renderMessage(context: RenderArgumentsType): unknown[] {
    const { functionName, message, locale, timeZone } = context;
    assertLocale(functionName, "locale", locale);
    assertTimeZone(functionName, timeZone);

    const parts: unknown[] = [];
    renderNodes(context, readNodes(functionName, message), undefined, parts);

    return parts;
}

/** Parses a text message; nodes are taken as they are. */
function readNodes(
    functionName: string,
    message: string | readonly MessageNodeType[],
): readonly MessageNodeType[] {
    if (typeof message !== "string") return message;

    const read = readMessage(message);
    if (read.success) return read.nodes;

    throw new RangeError(
        `${functionName}: message must be a valid message, received one where at index ${read.index}: ${read.reason}`,
    );
}

/** Adds the parts of some nodes; `count` is what `#` shows. */
function renderNodes(
    context: RenderArgumentsType,
    nodes: readonly MessageNodeType[],
    count: number | bigint | undefined,
    parts: unknown[],
): void {
    for (const node of nodes) {
        switch (node.type) {
            case "text":
                addPart(parts, node.text);
                break;
            case "argument":
                addPart(parts, renderPlain(context, node.name));
                break;
            case "number":
                addPart(
                    parts,
                    getNumberFormat(context.locale, node.options).format(
                        applyScale(readNumber(context, node.name), node.scale),
                    ),
                );
                break;
            case "date":
            case "time":
                addPart(parts, renderDate(context, node.name, node.options));
                break;
            case "count":
                addPart(
                    parts,
                    getNumberFormat(context.locale, {}).format(count ?? 0),
                );
                break;
            case "select": {
                const text = readText(context, node.name);
                const branch = findBranch(node.branches, text);
                renderNodes(context, branch, count, parts);
                break;
            }
            case "plural":
                renderPlural(context, node, parts);
                break;
            case "tag":
                renderTag(context, node, count, parts);
                break;
        }
    }
}

/** Adds a part, joining text to text and leaving empty text out. */
function addPart(parts: unknown[], part: unknown): void {
    if (part === "") return;

    const last = parts.length - 1;
    if (typeof part === "string" && typeof parts[last] === "string") {
        parts[last] += part;
    } else {
        parts.push(part);
    }
}

/** A plain `{x}`: text as it is, a date short, any other object as a part. */
function renderPlain(context: RenderArgumentsType, name: string): unknown {
    const value = readValue(context, name);

    if (value instanceof Date) {
        return renderDate(context, name, {
            dateStyle: "short",
            timeStyle: "short",
        });
    }

    return typeof value === "object" && !context.isTextOnly
        ? value
        : readText(context, name);
}

/** Multiplies by the scale of a skeleton, keeping a bigint exact when it can. */
function applyScale(value: number | bigint, scale: number): number | bigint {
    if (scale === 1) return value;

    return typeof value === "bigint" && Number.isInteger(scale)
        ? value * BigInt(scale)
        : multiplyDecimal(Number(value), scale);
}

/** A value that a number or plural can use. */
function readNumber(
    context: RenderArgumentsType,
    name: string,
): number | bigint {
    const value = readValue(context, name);
    if (typeof value === "number" || typeof value === "bigint") return value;

    throw new RangeError(
        `${context.functionName}: values.${name} must be a number, received ${typeof value === "object" ? "an object" : JSON.stringify(value)}`,
    );
}

/** Formats a `Date` or epoch milliseconds. */
function renderDate(
    context: RenderArgumentsType,
    name: string,
    options: Intl.DateTimeFormatOptions,
): string {
    const value = readValue(context, name);
    const date =
        value instanceof Date || typeof value === "number"
            ? new Date(value)
            : undefined;

    if (date === undefined || Number.isNaN(date.getTime())) {
        throw new RangeError(
            `${context.functionName}: values.${name} must be a valid Date or epoch milliseconds, received ${String(value)}`,
        );
    }

    const { locale, timeZone } = context;
    const zoned = timeZone === undefined ? options : { ...options, timeZone };
    const text = getDateTimeFormat(locale, zoned).format(date);

    // The parser refuses what `Intl` cannot write in English. Thai and a few
    // other languages lack only the pattern for the short generic zone name.
    return options.timeZoneName === "shortGeneric" && hasFiller(text)
        ? getDateTimeFormat(locale, {
              ...zoned,
              timeZoneName: "short",
          }).format(date)
        : text;
}

/** A value as text, which an object such as `{ name: "Ada" }` does not have. */
function readText(context: RenderArgumentsType, name: string): string {
    const value = readValue(context, name);
    if (typeof value !== "object") return String(value);

    throw new RangeError(
        `${context.functionName}: values.${name} must be text, a number or a boolean, received an object`,
    );
}

/** Picks the branch of a plural: an exact `=n`, then the rule, then `other`. */
function renderPlural(
    context: RenderArgumentsType,
    node: PluralNodeType,
    parts: unknown[],
): void {
    const value = readNumber(context, node.name);
    const exact = node.branches.find(
        ({ key }) =>
            key.startsWith("=") && Number(key.slice(1)) === Number(value),
    );
    const shown =
        typeof value === "bigint"
            ? value - BigInt(node.offset)
            : value - node.offset;
    const nodes =
        exact?.nodes ??
        findBranch(
            node.branches,
            getPluralRules(context.locale, node.isOrdinal).select(
                Number(shown),
            ),
        );

    renderNodes(context, nodes, shown, parts);
}

/** The nodes of the branch with this key, or of `other`. */
function findBranch(
    branches: readonly MessageBranchType[],
    key: string,
): readonly MessageNodeType[] {
    const branch =
        branches.find((candidate) => candidate.key === key) ??
        branches.find((candidate) => candidate.key === "other");

    return branch?.nodes ?? [];
}

/** Adds what a tag handler gives for the parts inside its tag. */
function renderTag(
    context: RenderArgumentsType,
    node: Extract<MessageNodeType, { type: "tag" }>,
    count: number | bigint | undefined,
    parts: unknown[],
): void {
    const handler = readOwn(context.tags, node.name) as
        ((children: unknown) => unknown) | undefined;
    if (handler === undefined) {
        throw new RangeError(
            `${context.functionName}: tags.${node.name} must be a function, received undefined`,
        );
    }

    const children: unknown[] = [];
    renderNodes(context, node.children, count, children);
    addPart(parts, handler(context.isTextOnly ? children.join("") : children));
}

/** A value the message uses, which must be there. */
function readValue(context: RenderArgumentsType, name: string): unknown {
    const value = readOwn(context.values, name);
    if (value !== undefined && value !== null) return value;

    throw new RangeError(
        `${context.functionName}: values.${name} must be given, received ${String(value)}`,
    );
}

/** An own property, so that `constructor` is not found by accident. */
function readOwn(
    record: Readonly<Record<string, unknown>> | undefined,
    key: string,
): unknown {
    return record !== undefined && Object.hasOwn(record, key)
        ? record[key]
        : undefined;
}

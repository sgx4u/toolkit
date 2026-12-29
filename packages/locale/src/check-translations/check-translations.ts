import { maximumDepth } from "../constants/limit.constant.js";
import { parseMessage } from "../parse-message/parse-message.js";
import type { MessageNodeType } from "../types/message-node.type.js";
import type { MessageCatalogType } from "../types/message.type.js";
import { assertLocale } from "../utils/assert-locale.util.js";
import { readKey } from "../utils/message-catalog.util.js";
import { getPluralRules } from "../utils/intl-formatters.util.js";
import type {
    CheckTranslationsArgumentsType,
    CheckTranslationsIssueType,
    TranslationIssueType,
} from "./check-translations.type.js";

type PluralNodeType = Extract<MessageNodeType, { type: "plural" }>;

/** What a message uses. */
type UsesType = {
    /** For each argument, the typed uses of it: `number`, `date`, `select`. */
    argumentTypes: Map<string, Set<string>>;
    tags: Set<string>;
    plurals: PluralNodeType[];
    selectKeys: Map<string, Set<string>>;
};

/** A message that was read, or the reason it was not. */
type ReadType = { uses: UsesType } | { reason: string };

/** Adds one issue of the current locale and key. */
type ReportType = (type: TranslationIssueType, detail: string) => void;

/** The plural categories in the order CLDR lists them. */
const categoryOrder = ["zero", "one", "two", "few", "many", "other"];

/** The largest integer that a plural category is looked for. */
const largestCheckedValue = 200;

/** The category of each integer from 0, read once for each set of rules. */
const categoriesByRules = new WeakMap<Intl.PluralRules, string[]>();

/**
 * Compares the catalogs with the source catalog and lists what is wrong.
 *
 * For every other locale: `missing-key` (also for `""`), `extra-key`,
 * `invalid-message`, `missing-argument`, `extra-argument`, `argument-type`,
 * `missing-tag`, `extra-tag` and `unknown-select-key`. For every locale, the
 * source too: `invalid-message`, `missing-plural-category` and
 * `unknown-plural-category`. Names are collected over all branches, so "one
 * file" without `#` is fine. `argument-type` compares number, date and select
 * uses; a plain `{x}` fits all. A plural category is missing when an integer
 * from 0 to 200, and not below the offset, needs it and no keyword or `=n`
 * covers it. An extra key is listed but its message is not read. A select key
 * is unknown when the source selects on the same name and has no such key. An
 * invalid source message skips the comparisons for its key.
 *
 * A `null`, a number or another value that is not text or a group counts as
 * no message.
 *
 * The issues come in the order of the locales, then of the source keys, with
 * the extra keys of a locale last. Each is listed once.
 *
 * @throws `RangeError` when `sourceLocale` is not in `catalogs`, a catalog
 * name is not a BCP 47 language tag, or a catalog is nested more than 64
 * levels deep, as one that contains itself is.
 *
 * @decision French `many` and the like are not asked for, because no integer from 0 to 200 needs them.
 *
 * @example
 * checkTranslations({
 *     sourceLocale: "en",
 *     catalogs: { en: { by: "By {name}" }, fr: { by: "D'{name}" } },
 * });
 * // [{ type: "missing-argument", locale: "fr", key: "by", detail: "name" }]
 *
 * @see {@link parseMessage}
 * @see {@link createTranslator}
 */
export function checkTranslations({
    catalogs,
    sourceLocale,
}: CheckTranslationsArgumentsType): CheckTranslationsIssueType[] {
    if (!Object.hasOwn(catalogs, sourceLocale)) {
        throw new RangeError(
            `checkTranslations: sourceLocale must be a name in catalogs, received ${JSON.stringify(sourceLocale)}`,
        );
    }

    const source = readCatalog(catalogs[sourceLocale]!);
    const sourceReads = new Map(
        [...source].map(([key, message]) => [key, readUses(message)]),
    );
    const issues: CheckTranslationsIssueType[] = [];

    for (const [locale, catalog] of Object.entries(catalogs)) {
        assertLocale("checkTranslations", "a catalog name", locale);
        const isSource = locale === sourceLocale;
        const messages = isSource ? source : readCatalog(catalog);

        for (const [key, sourceRead] of sourceReads) {
            const report = reporter(issues, locale, key);
            const message = messages.get(key);

            if (isSource) {
                checkRead(sourceRead, locale, report);
            } else if (message === undefined || message === "") {
                report("missing-key", "");
            } else {
                const read = readUses(message);
                checkRead(read, locale, report);
                if ("uses" in read && "uses" in sourceRead) {
                    compareUses(sourceRead.uses, read.uses, report);
                }
            }
        }

        for (const key of messages.keys()) {
            if (!source.has(key))
                reporter(issues, locale, key)("extra-key", "");
        }
    }

    return issues;
}

/** The messages of a catalog by their dotted keys, in their order. */
function readCatalog(catalog: MessageCatalogType): Map<string, string> {
    const messages = new Map<string, string>();
    walk(catalog, "", 0);

    return messages;

    /** Adds the messages under one level. */
    function walk(
        level: MessageCatalogType,
        prefix: string,
        depth: number,
    ): void {
        if (depth >= maximumDepth) {
            throw new RangeError(
                `checkTranslations: a catalog must be nested at most ${maximumDepth} levels deep, received a deeper one`,
            );
        }

        // A `null` from a JSON file has no entries, so it is no message.
        for (const [name, value] of Object.entries(level ?? {})) {
            const key = prefix + name;
            if (typeof value !== "string") {
                walk(value, `${key}.`, depth + 1);
            } else {
                // Two places can share a key; take what `getMessage` finds.
                const found = readKey(catalog, key);
                if (found !== undefined) messages.set(key, found);
            }
        }
    }
}

/** Reads a message and collects what it uses. */
function readUses(message: string): ReadType {
    const read = parseMessage(message);
    if (!read.success) return { reason: read.reason };

    const uses: UsesType = {
        argumentTypes: new Map(),
        tags: new Set(),
        plurals: [],
        selectKeys: new Map(),
    };
    collect(read.nodes, uses);

    return { uses };
}

/** Adds what some nodes use, through all branches and tags. */
function collect(nodes: readonly MessageNodeType[], uses: UsesType): void {
    for (const node of nodes) {
        switch (node.type) {
            case "argument":
                setOf(uses.argumentTypes, node.name);
                break;
            case "number":
                setOf(uses.argumentTypes, node.name).add("number");
                break;
            case "date":
            case "time":
                setOf(uses.argumentTypes, node.name).add("date");
                break;
            case "plural":
                setOf(uses.argumentTypes, node.name).add("number");
                uses.plurals.push(node);
                for (const branch of node.branches) collect(branch.nodes, uses);
                break;
            case "select":
                setOf(uses.argumentTypes, node.name).add("select");
                for (const branch of node.branches) {
                    setOf(uses.selectKeys, node.name).add(branch.key);
                    collect(branch.nodes, uses);
                }
                break;
            case "tag":
                uses.tags.add(node.name);
                collect(node.children, uses);
                break;
        }
    }
}

/** The set under a name, made when it is not there. */
function setOf(map: Map<string, Set<string>>, name: string): Set<string> {
    let set = map.get(name);
    if (set === undefined) {
        set = new Set();
        map.set(name, set);
    }

    return set;
}

/** Makes the function that adds the issues of one key, each once. */
function reporter(
    issues: CheckTranslationsIssueType[],
    locale: string,
    key: string,
): ReportType {
    const reported = new Set<string>();

    return (type, detail) => {
        const identity = `${type}\n${detail}`;
        if (reported.has(identity)) return;
        reported.add(identity);
        issues.push({ type, locale, key, detail });
    };
}

/** Reports what is wrong with a message on its own. */
function checkRead(read: ReadType, locale: string, report: ReportType): void {
    if ("reason" in read) {
        report("invalid-message", read.reason);
        return;
    }

    for (const plural of read.uses.plurals) {
        const rules = getPluralRules(locale, plural.isOrdinal);
        const keys = new Set(
            plural.branches.map(({ key }) =>
                key.startsWith("=") ? `=${Number(key.slice(1))}` : key,
            ),
        );

        const checkedCategories = readCheckedCategories(rules);
        const missing = new Set<string>();

        // Below the offset there is nothing left to count.
        for (
            let value = Math.max(0, plural.offset);
            value <= largestCheckedValue;
            value++
        ) {
            const counted = value - plural.offset;
            // A negative offset counts past the integers that were read.
            const category =
                checkedCategories[counted] ?? rules.select(counted);
            if (!keys.has(category) && !keys.has(`=${value}`)) {
                missing.add(category);
            }
        }

        for (const category of categoryOrder) {
            if (missing.has(category)) {
                report("missing-plural-category", category);
            }
        }

        const categories: readonly string[] =
            rules.resolvedOptions().pluralCategories;
        for (const key of keys) {
            if (!key.startsWith("=") && !categories.includes(key)) {
                report("unknown-plural-category", key);
            }
        }
    }
}

/** The plural category of each integer up to the largest one checked. */
function readCheckedCategories(rules: Intl.PluralRules): string[] {
    let categories = categoriesByRules.get(rules);
    if (categories === undefined) {
        categories = Array.from(
            { length: largestCheckedValue + 1 },
            (_, value) => rules.select(value),
        );
        categoriesByRules.set(rules, categories);
    }

    return categories;
}

/** Reports how a translation differs from its source message. */
function compareUses(
    source: UsesType,
    translation: UsesType,
    report: ReportType,
): void {
    const names = translation.argumentTypes;

    for (const name of source.argumentTypes.keys()) {
        if (!names.has(name)) report("missing-argument", name);
    }
    for (const name of names.keys()) {
        if (!source.argumentTypes.has(name)) report("extra-argument", name);
    }
    for (const [name, types] of names) {
        const expected = source.argumentTypes.get(name);
        if (
            expected !== undefined &&
            expected.size > 0 &&
            [...types].some((type) => !expected.has(type))
        ) {
            report("argument-type", name);
        }
    }
    for (const tag of source.tags) {
        if (!translation.tags.has(tag)) report("missing-tag", tag);
    }
    for (const tag of translation.tags) {
        if (!source.tags.has(tag)) report("extra-tag", tag);
    }
    for (const [name, keys] of translation.selectKeys) {
        const expected = source.selectKeys.get(name);
        if (expected === undefined) continue;
        for (const key of keys) {
            if (!expected.has(key)) {
                report("unknown-select-key", key);
            }
        }
    }
}

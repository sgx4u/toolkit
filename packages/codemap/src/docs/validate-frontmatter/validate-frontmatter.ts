import type { DocKindType } from "../find-doc-files/find-doc-files.type.js";
import type { DocType } from "../read-docs/read-docs.type.js";

/** Says what a value must be, after the key's name; `undefined` when it is fine. */
type ValueRuleType = (
    value: unknown,
    doc: DocType,
    values: Readonly<Record<string, unknown>>,
) => string | undefined;

const TASK_STATUSES: readonly unknown[] = ["todo", "done", "cancelled"];

/** The `type` each kind of page writes. */
const TYPES: Readonly<Record<DocKindType, string>> = {
    brain: "brain-entry",
    product: "product",
    module: "module",
    task: "task",
};

const id: ValueRuleType = (value, doc) => {
    const expected = expectedDocId(doc);

    return value === expected ? undefined : `must be "${expected}"`;
};

const type: ValueRuleType = (value, doc) => {
    const expected = TYPES[doc.kind];

    return value === expected ? undefined : `must be "${expected}"`;
};

const text: ValueRuleType = (value) =>
    typeof value === "string" && value.trim() !== ""
        ? undefined
        : "must be text";

const textList: ValueRuleType = (value) =>
    Array.isArray(value) && value.every((item) => typeof item === "string")
        ? undefined
        : "must be a list of text";

const date: ValueRuleType = (value) =>
    typeof value === "string" && isCalendarDate(value)
        ? undefined
        : "must be a date written YYYY-MM-DD";

const status: ValueRuleType = (value) =>
    TASK_STATUSES.includes(value)
        ? undefined
        : "must be todo, done or cancelled";

const branch: ValueRuleType = (value, doc, values) => {
    if (values.status === "done" && typeof value === "string") {
        // A record of the branch that was used; a follow-up may have a suffix.
        return undefined;
    }

    const expected = `task/${expectedDocId(doc).replaceAll("/", "-")}`;

    return value === null || value === expected
        ? undefined
        : `must be null or "${expected}"`;
};

const pullRequest: ValueRuleType = (value) =>
    value === null ||
    (Number.isInteger(value) && (value as number) > 0) ||
    (typeof value === "string" && /^https:\/\/\S+\/\d+$/u.test(value))
        ? undefined
        : "must be null, a pull request number or its URL";

/** The keys of each kind of page. */
const KEY_RULES: Readonly<
    Record<DocKindType, Readonly<Record<string, ValueRuleType>>>
> = {
    brain: { id, type, updated: date },
    product: { id, type, updated: date },
    module: { id, type, code: textList, graph: textList, updated: date },
    task: {
        id,
        title: text,
        type,
        status,
        depends_on: textList,
        links: textList,
        graph: textList,
        branch,
        pr: pullRequest,
        created: date,
        updated: date,
    },
};

/** The keys a page may leave out; one it has is checked like any other. */
const OPTIONAL_KEYS: ReadonlySet<string> = new Set(["graph", "pr"]);

/**
 * Checks a page's frontmatter: its keys, their types and allowed values, and
 * that `id`, `type` and `branch` match the file's place.
 */
export function validateFrontmatter(doc: DocType): string[] {
    return listFrontmatterProblems(doc).map(({ message }) => message);
}

/**
 * Checks a page's frontmatter like `validateFrontmatter`, and says which key
 * each problem is about, so a caller never has to read the message.
 */
export function listFrontmatterProblems(
    doc: DocType,
): { key: string | undefined; message: string }[] {
    const { frontmatter } = doc;
    if (frontmatter.kind === "problem") {
        return [{ key: undefined, message: frontmatter.message }];
    }

    const { values } = frontmatter;
    const rules = KEY_RULES[doc.kind];
    const problems: { key: string | undefined; message: string }[] = [];

    for (const [key, rule] of Object.entries(rules)) {
        if (!Object.hasOwn(values, key)) {
            if (!OPTIONAL_KEYS.has(key)) {
                problems.push({
                    key,
                    message: `the frontmatter key "${key}" is missing`,
                });
            }

            continue;
        }

        const problem = rule(values[key], doc, values);
        if (problem !== undefined) {
            problems.push({
                key,
                message: `"${key}" ${problem}, not ${formatValue(values[key])}`,
            });
        }
    }

    for (const key of Object.keys(values)) {
        if (!Object.hasOwn(rules, key)) {
            problems.push({
                key,
                message: `the frontmatter key "${key}" is not known here`,
            });
        }
    }

    if (doc.kind === "task" && values.status === "done" && values.pr === null) {
        problems.push({
            key: "pr",
            message: 'a "done" task must name its pull request in "pr"',
        });
    }

    return problems;
}

/** The id a page must have by its place, such as `bookmarks/tags/T-002`. */
function expectedDocId(doc: DocType): string {
    if (doc.kind === "task") {
        return `${doc.modulePath}/T-${doc.taskNumber}`;
    }

    return doc.kind === "module" ? doc.modulePath : doc.kind;
}

/** Whether text is a day that exists, written `YYYY-MM-DD`. */
function isCalendarDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) {
        return false;
    }

    const time = Date.parse(`${value}T00:00:00Z`);

    // A day past the end of its month parses in some engines and rolls over.
    return (
        !Number.isNaN(time) && new Date(time).toISOString().startsWith(value)
    );
}

/** A value as short JSON, for a message. */
function formatValue(value: unknown): string {
    const json = JSON.stringify(value) ?? String(value);

    return json.length > 80 ? `${json.slice(0, 77)}...` : json;
}

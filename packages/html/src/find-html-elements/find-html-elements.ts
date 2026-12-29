import type {
    HtmlElementNodeType,
    HtmlNodeType,
} from "../parse-html/parse-html.type.js";
import type { FindHtmlElementsArgumentsType } from "./find-html-elements.type.js";

/** What one element must be, such as `a.b[c]`. */
type CompoundType = {
    /** The tag name in lowercase, or `undefined` for any. */
    name: string | undefined;
    ids: string[];
    classes: string[];
    attributes: { name: string; value: string | undefined }[];
};

/** A compound and its place in the selector it is part of. */
type StepType = CompoundType & {
    /** Whether the compound before this one must be the parent. */
    isChild: boolean;
    isFirst: boolean;
    isLast: boolean;
};

/** Which parts of the selector the elements above have matched. */
type ContextType = {
    parent: readonly boolean[];
    ancestors: readonly boolean[];
};

const identifier =
    "(?:[A-Za-z_\\u0080-\\uffff]|-(?![0-9]))[\\w\\u0080-\\uffff-]*";

/**
 * Finds the elements of a parsed tree that a CSS selector matches.
 *
 * The result holds the nodes of the tree itself, in document order and each
 * once, so a change to one changes the tree. No match gives `[]`.
 *
 * The selector may use tag names, `*`, `#id`, `.class`, `[attribute]`,
 * `[attribute="value"]` (also with single quotes or a bare word), a space
 * for a descendant, `>` for a child and commas for a list. Tag and attribute
 * names match in any case; ids, classes and values match exactly. Anything
 * else, such as `:first-child`, `+`, `~`, `^=` or a backslash, and an empty
 * selector give `undefined`. Nothing throws and no input is mutated.
 *
 * @example
 * findHtmlElements({ nodes: parseHtml('<a href="/x">x</a><a>y</a>'), selector: "a[href]" })?.length // 1
 * findHtmlElements({ nodes: parseHtml("<p>x</p>"), selector: "table" }) // []
 * findHtmlElements({ nodes: parseHtml("<p>x</p>"), selector: "p:hover" }) // undefined
 * @see {@link extractHtmlLinks} Returns the links of HTML.
 * @see {@link parseHtml} Makes the tree.
 * @see {@link stringifyHtml} Writes elements back as HTML.
 * @see {@link extractHtmlMetadata} Reads the title and picture of a page.
 */
export function findHtmlElements({
    nodes,
    selector,
}: FindHtmlElementsArgumentsType): HtmlElementNodeType[] | undefined {
    const steps = parseSelector(selector);
    if (steps === undefined) return undefined;

    const found: HtmlElementNodeType[] = [];
    const none = steps.map(() => false);
    searchNodes({
        nodes,
        steps,
        context: { parent: none, ancestors: none },
        found,
    });

    return found;
}

/**
 * The steps of every selector of the list, in one list, or `undefined` for a
 * selector that is not supported.
 */
function parseSelector(selector: string): StepType[] | undefined {
    const text = selector.trim();
    const combinator = /[\t\n\f\r ]*(?:([>,])[\t\n\f\r ]*)?/y;
    const steps: StepType[] = [];
    let index = 0;
    let isFirst = true;
    let isChild = false;
    for (;;) {
        const read = readCompound(text, index);
        if (read === undefined) return undefined;
        index = read.end;

        combinator.lastIndex = index;
        const match = index === text.length ? null : combinator.exec(text);
        const isLast = index === text.length || match?.[1] === ",";
        steps.push({ ...read.compound, isChild, isFirst, isLast });
        if (index === text.length) return steps;
        if (!match?.[0]) return undefined;

        index = combinator.lastIndex;
        isFirst = isLast;
        isChild = match[1] === ">";
    }
}

/** Reads one compound at `start`, or `undefined` when none is there. */
function readCompound(
    text: string,
    start: number,
): { compound: CompoundType; end: number } | undefined {
    const tag = new RegExp(`\\*|${identifier}`, "y");
    const part = new RegExp(
        `([#.])(${identifier})|\\[\\s*(${identifier}(?::${identifier})?)(?:\\s*=\\s*(?:"([^"\\\\]*)"|'([^'\\\\]*)'|(${identifier})))?\\s*\\]`,
        "y",
    );
    const compound: CompoundType = {
        name: undefined,
        ids: [],
        classes: [],
        attributes: [],
    };
    tag.lastIndex = start;
    const name = tag.exec(text)?.[0];
    if (name !== undefined && name !== "*") compound.name = name.toLowerCase();
    let end = name === undefined ? start : tag.lastIndex;

    part.lastIndex = end;
    for (let match = part.exec(text); match; match = part.exec(text)) {
        const [, mark, word, attribute, double, single, bare] = match;
        if (mark === "#") compound.ids.push(word!);
        else if (mark === ".") compound.classes.push(word!);
        else {
            compound.attributes.push({
                name: attribute!.toLowerCase(),
                value: double ?? single ?? bare,
            });
        }

        end = part.lastIndex;
    }

    return end === start ? undefined : { compound, end };
}

/** Adds the matching elements of `nodes` and of what is inside them. */
function searchNodes({
    nodes,
    steps,
    context,
    found,
}: {
    nodes: readonly HtmlNodeType[];
    steps: readonly StepType[];
    context: ContextType;
    found: HtmlElementNodeType[];
}): void {
    for (const node of nodes) {
        if (node.type !== "element") continue;

        // Entry `i` says the selector up to step `i` matches here, so
        // no element is searched for twice.
        const matched = steps.map(
            (step, index) =>
                (step.isFirst ||
                    (step.isChild ? context.parent : context.ancestors)[
                        index - 1
                    ]!) &&
                matchesCompound(node, step),
        );
        if (steps.some(({ isLast }, index) => isLast && matched[index])) {
            found.push(node);
        }

        searchNodes({
            nodes: node.children,
            steps,
            context: {
                parent: matched,
                ancestors: matched.map(
                    (isMatched, index) =>
                        isMatched || context.ancestors[index]!,
                ),
            },
            found,
        });
    }
}

/** Whether the element itself is what the compound asks for. */
function matchesCompound(
    { name, attributes }: HtmlElementNodeType,
    compound: CompoundType,
): boolean {
    if (compound.name !== undefined && compound.name !== name) return false;
    const read = (attribute: string): string | undefined =>
        Object.hasOwn(attributes, attribute)
            ? attributes[attribute]
            : undefined;
    if (compound.ids.some((id) => read("id") !== id)) return false;
    if (compound.classes.length > 0) {
        const classes = new Set((read("class") ?? "").split(/[\t\n\f\r ]+/));
        if (!compound.classes.every((word) => classes.has(word))) return false;
    }

    return compound.attributes.every(
        ({ name: attribute, value }) =>
            read(attribute) !== undefined &&
            (value === undefined || read(attribute) === value),
    );
}

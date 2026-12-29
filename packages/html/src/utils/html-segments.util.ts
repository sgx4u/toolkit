import { blockElements } from "../constants/html-elements.constant.js";
import { readHtmlSource } from "../parse-html/parse-html.js";
import type {
    HtmlNodeType,
    HtmlTextNodeType,
} from "../parse-html/parse-html.type.js";
import { readHtmlReference } from "./html-entities.util.js";

/** Elements whose content is not on the page, so text runs on around them. */
const unseenElements: ReadonlySet<string> = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "datalist noembed noframes noscript script style template title".split(
        " ",
    ),
);

/** Elements shown as a thing of their own, which text does not run across. */
const separateElements: ReadonlySet<string> = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "audio canvas embed iframe img input math object plaintext select svg textarea video xmp".split(
        " ",
    ),
);

/**
 * One UTF-16 unit of a segment: where it is written in the HTML, and in which
 * run of text. `run` is `-1` when nothing may be written around it.
 */
export type HtmlCharacterType = { run: number; start: number; end: number };

/** Text that a reader sees in one piece, within one block. */
export type HtmlSegmentType = {
    /** The decoded text. Outside `pre`, a run of whitespace is one space. */
    text: string;
    /** Where each unit of `text` is written. */
    characters: HtmlCharacterType[];
    isPreformatted: boolean;
};

/** What the walk over the tree fills in. */
type WalkType = {
    html: string;
    runs: ReadonlyMap<HtmlTextNodeType, HtmlCharacterType[]>;
    closed: ReadonlySet<string>;
    edges: ReadonlySet<string>;
    segments: HtmlSegmentType[];
    units: string[];
    characters: HtmlCharacterType[];
    /** Whether the last unit is a space that stands for whitespace. */
    endsWithGap: boolean;
};

/**
 * The visible text of HTML in pieces that end at block boundaries, `<br>`,
 * table cells and pictures, with the place of every character. Text inside an
 * element named in `closed` is part of its segment but has the run `-1`. A
 * segment also ends where an element named in `edges` starts or ends.
 *
 * @example
 * readHtmlSegments("<p>a&amp;<p>b").map(({ text }) => text) // ["a&", "b"]
 */
export function readHtmlSegments(
    html: string,
    closed: ReadonlySet<string> = new Set(),
    edges: ReadonlySet<string> = new Set(),
): HtmlSegmentType[] {
    const runs = new Map<HtmlTextNodeType, HtmlCharacterType[]>();
    let count = 0;
    const nodes = readHtmlSource(html, undefined, ({ node, start, end }) => {
        const run = { run: count++, start, end };
        const list = runs.get(node);
        if (list === undefined) runs.set(node, [run]);
        else list.push(run);
    });
    const walk: WalkType = {
        html,
        runs,
        closed,
        edges,
        segments: [],
        units: [],
        characters: [],
        endsWithGap: false,
    };
    readNodes({ walk, nodes, isPreformatted: false, isClosed: false });
    endSegment(walk, false);

    return walk.segments;
}

/** Adds the text of the nodes to the segments. */
function readNodes({
    walk,
    nodes,
    isPreformatted,
    isClosed,
}: {
    walk: WalkType;
    nodes: readonly HtmlNodeType[];
    isPreformatted: boolean;
    isClosed: boolean;
}): void {
    for (const node of nodes) {
        if (node.type === "text") {
            for (const run of walk.runs.get(node) ?? []) {
                readRun({ walk, run, isPreformatted, isClosed });
            }
        } else if (node.type === "element" && !unseenElements.has(node.name)) {
            const { name } = node;
            const isSeparate = separateElements.has(name);
            const isBlock =
                walk.edges.has(name) ||
                isSeparate ||
                blockElements.has(name) ||
                name === "td" ||
                name === "th";
            if (isBlock) endSegment(walk, isPreformatted);
            if (isSeparate) continue;
            const isInPre = isPreformatted || name === "pre";
            readNodes({
                walk,
                nodes: node.children,
                isPreformatted: isInPre,
                isClosed: isClosed || walk.closed.has(name),
            });
            if (isBlock) endSegment(walk, isInPre);
        }
    }
}

/** Decodes one run of text and notes where each character is written. */
function readRun({
    walk,
    run,
    isPreformatted,
    isClosed,
}: {
    walk: WalkType;
    run: HtmlCharacterType;
    isPreformatted: boolean;
    isClosed: boolean;
}): void {
    const text = walk.html.slice(run.start, run.end);
    const id = isClosed ? -1 : run.run;
    for (let index = 0; index < text.length;) {
        const { decoded, next } = readCharacter(text, index);
        const place = {
            run: id,
            start: run.start + index,
            end: run.start + next,
        };
        for (let unit = 0; unit < decoded.length; unit += 1) {
            addUnit(walk, decoded.charAt(unit), place, isPreformatted);
        }

        index = next;
    }
}

/**
 * The character or reference written at `index`, read as the parser reads it,
 * and where it ends.
 */
function readCharacter(
    text: string,
    index: number,
): { decoded: string; next: number } {
    const character = text.charAt(index);
    if (character === "&") {
        const reference = readHtmlReference({
            text,
            start: index,
            level: "html5",
            isAttribute: false,
        });
        if (reference !== undefined) {
            return {
                decoded: reference.replacement,
                next: reference.nextIndex,
            };
        }
    }
    if (character === "\r") {
        const length = text.charAt(index + 1) === "\n" ? 2 : 1;

        return { decoded: "\n", next: index + length };
    }

    return {
        decoded: character === "\0" ? "\uFFFD" : character,
        next: index + 1,
    };
}

/** Adds one unit to the segment, with whitespace collapsed outside `pre`. */
function addUnit(
    walk: WalkType,
    unit: string,
    place: HtmlCharacterType,
    isPreformatted: boolean,
): void {
    const isGap = !isPreformatted && "\t\n\f\r ".includes(unit);
    if (isGap && (walk.endsWithGap || walk.units.length === 0)) return;
    walk.endsWithGap = isGap;
    walk.units.push(isGap || unit === "\u00a0" ? " " : unit);
    walk.characters.push(place);
}

/** Ends the segment, without the whitespace at its end. */
function endSegment(walk: WalkType, isPreformatted: boolean): void {
    if (walk.endsWithGap) {
        walk.units.pop();
        walk.characters.pop();
    }
    if (walk.units.length > 0) {
        walk.segments.push({
            text: walk.units.join(""),
            characters: walk.characters,
            isPreformatted,
        });
    }

    walk.units = [];
    walk.characters = [];
    walk.endsWithGap = false;
}

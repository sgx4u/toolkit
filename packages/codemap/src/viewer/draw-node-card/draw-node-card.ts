import {
    GRAPH_NODE_HEIGHT,
    GRAPH_NODE_WIDTH,
} from "../../constants/graph.constants.js";
import { KIND_LABELS } from "../../constants/kind-labels.constants.js";
import type { GraphNodeType } from "../../graph/build-graph/build-graph.type.js";

/**
 * The characters an XML document cannot hold, even escaped: the control
 * characters but tab, line feed and carriage return, and U+FFFE and U+FFFF.
 */
// eslint-disable-next-line no-control-regex
const XML_FORBIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/gu;

const PADDING = 14;
const FRAME_WIDTH = 7;

/** More pixels than the node's own size, so the text stays sharp when zoomed in. */
const IMAGE_SCALE = 2;

/** How wide a character is, as a share of the font size. */
const CHARACTER_WIDTH = 0.56;

/**
 * Draws what a node says on the canvas: its name, its kind, a one-line
 * signature and the start of its summary.
 */
export function drawNodeCard(node: GraphNodeType): string {
    const kind = KIND_LABELS[node.kind];
    const kindWidth = measureChip(kind);
    const room = GRAPH_NODE_WIDTH - 2 * PADDING;
    const signature = describeSignature(node);

    return `data:image/svg+xml,${encodeURIComponent(
        [
            `<svg xmlns="http://www.w3.org/2000/svg" width="${GRAPH_NODE_WIDTH * IMAGE_SCALE}" height="${GRAPH_NODE_HEIGHT * IMAGE_SCALE}" viewBox="0 0 ${GRAPH_NODE_WIDTH} ${GRAPH_NODE_HEIGHT}" font-family="system-ui, sans-serif">`,
            node.attention === undefined ? "" : drawHatchedFrame(),
            drawText({
                text: node.label,
                y: 26,
                size: 13.5,
                width: room,
                style: 'font-weight="600" fill="#e6e9ee"',
            }),
            drawChip({ text: kind, x: PADDING, width: kindWidth }),
            signature === undefined
                ? ""
                : drawText({
                      text: signature,
                      x: PADDING + kindWidth + 6,
                      y: 44,
                      size: 10.5,
                      width: room - kindWidth - 6,
                      style: 'fill="#a3adba"',
                  }),
            node.summary === undefined
                ? ""
                : drawText({
                      text: node.summary.split("\n", 1)[0] ?? "",
                      y: 62,
                      size: 11,
                      width: room,
                      style: 'fill="#c3cad4"',
                  }),
            "</svg>",
        ].join(""),
    )}`;
}

/** The width of the box that holds the kind. */
function measureChip(text: string): number {
    return Math.ceil(text.length * 10 * CHARACTER_WIDTH) + 10;
}

/** How a component, a function or a constant is used, in a few words. */
function describeSignature(node: GraphNodeType): string | undefined {
    if (node.props !== undefined) {
        return countOf(node.props.length, "prop");
    }

    const parts = [
        ...(node.params === undefined
            ? []
            : [countOf(node.params.length, "param")]),
        ...(node.returns === undefined ? [] : [`→ ${node.returns}`]),
    ];

    return parts.length === 0 ? node.type : parts.join(" ");
}

/** A number with its noun, with an `s` unless it is one. */
function countOf(count: number, word: string): string {
    return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** Draws the frame of a node that needs attention. */
function drawHatchedFrame(): string {
    const inset = FRAME_WIDTH / 2;

    return [
        '<pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V8" stroke="#e0a83a" stroke-width="7"/></pattern>',
        `<rect x="${inset}" y="${inset}" width="${GRAPH_NODE_WIDTH - FRAME_WIDTH}" height="${GRAPH_NODE_HEIGHT - FRAME_WIDTH}" rx="6" fill="none" stroke="url(#hatch)" stroke-width="${FRAME_WIDTH}"/>`,
    ].join("");
}

/** Draws one line of text, cut with `…` at its width. */
function drawText(options: {
    text: string;
    x?: number;
    y: number;
    size: number;
    width: number;
    style: string;
}): string {
    const { text, x = PADDING, y, size, width, style } = options;

    const maximumLength = Math.floor(width / (size * CHARACTER_WIDTH));
    const characters = [...text];
    const shown =
        characters.length > maximumLength
            ? `${characters
                  .slice(0, maximumLength - 1)
                  .join("")
                  .trimEnd()}…`
            : text;

    return `<text x="${x}" y="${y}" font-size="${size}" ${style}>${escapeXml(shown)}</text>`;
}

/** Draws the kind in a box. */
function drawChip(chip: { text: string; x: number; width: number }): string {
    const { text, x, width } = chip;

    return `<rect x="${x}" y="33" width="${width}" height="15" rx="4" fill="#313a47"/><text x="${x + width / 2}" y="44" font-size="10" text-anchor="middle" fill="#e6e9ee">${escapeXml(text)}</text>`;
}

/**
 * Makes text safe for an SVG: no markup, no character XML forbids, and no half
 * of a surrogate pair.
 */
function escapeXml(text: string): string {
    return text
        .toWellFormed()
        .replaceAll(XML_FORBIDDEN, "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}

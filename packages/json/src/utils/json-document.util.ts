import { createJsonScan, finishScan, scanJson } from "./json-scan.util.js";
import { blankComments, blankTrailingCommas } from "./jsonc-blank.util.js";

/** A value in the text, with the items of an object or array. */
export type NodeType = {
    start: number;
    end: number;
    isArray?: boolean;
    items?: ItemType[];
};

/** An item of an array, or a key with its value, and the comma after it. */
export type ItemType = {
    key: string;
    start: number;
    /** Where the key ends; an item of an array has no key. */
    keyEnd: number | undefined;
    value: NodeType;
    comma: number | undefined;
};

/**
 * Finds the place of every value, or returns `undefined` for text that is not
 * JSON. The comments and trailing commas are written over with spaces, so the
 * strict check reads the rest and each index stays true.
 */
export function readDocument(text: string): NodeType | undefined {
    const commented = blankComments(text);
    const plain = blankTrailingCommas(commented);
    const start = text.charCodeAt(0) === 0xfeff ? 1 : 0;
    const scan = createJsonScan(start);
    const open: NodeType[] = [];
    let root: NodeType | undefined;
    let key: NodeType | undefined;
    scanJson(scan, plain, start, {
        start(index, isKey, first) {
            const node: NodeType = { start: index, end: plain.length };
            if (first === "{" || first === "[") {
                node.isArray = first === "[";
                node.items = [];
            }

            const parent = open.at(-1);
            if (isKey) {
                key = node;
            } else if (parent) {
                parent.items!.push({
                    key: key ? readKey(text, key) : "",
                    start: (key ?? node).start,
                    keyEnd: key?.end,
                    value: node,
                    comma: undefined,
                });
                key = undefined;
            } else {
                root = node;
            }

            open.push(node);
        },
        end(index) {
            open.pop()!.end = index;
            const item = open.at(-1)?.items?.at(-1);
            if (item?.value.end === index) {
                const comma = endOfMatch(/\s*,/y, commented, index);
                item.comma = comma && comma - 1;
            }

            return false;
        },
    });
    finishScan(scan);

    return scan.error ? undefined : root;
}

/** Returns the text of a key. */
function readKey(text: string, { start, end }: NodeType): string {
    return JSON.parse(text.slice(start, end)) as string;
}

/** Returns where the match of a sticky pattern at `start` ends. */
export function endOfMatch(
    pattern: RegExp,
    text: string,
    start: number,
): number | undefined {
    pattern.lastIndex = start;

    return pattern.test(text) ? pattern.lastIndex : undefined;
}

/** Returns the item that one token of a pointer names. */
export function findItem(node: NodeType, token: string): ItemType | undefined {
    if (!node.isArray) {
        return node.items?.filter(({ key }) => key === token).at(-1);
    }

    return /^(?:0|[1-9]\d*)$/.test(token)
        ? node.items?.[Number(token)]
        : undefined;
}

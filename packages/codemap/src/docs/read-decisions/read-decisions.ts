import { MODULES_PATH, PRODUCT_PATH } from "../../constants/docs.constants.js";
import { findSection } from "../../utils/find-section.util.js";
import { lineNumberAt } from "../../utils/line-number.util.js";
import { resolveLink } from "../extract-links/extract-links.js";
import type { DocType } from "../read-docs/read-docs.type.js";
import type {
    DecisionStatusType,
    DecisionType,
} from "./read-decisions.type.js";

/** A decision named on a status line: a link, or an id such as `bookmarks/D-002`. */
const REFERENCE =
    /\[[^\]]*\]\((?<target>[^)]*)\)|(?:(?<owner>[a-z0-9/-]+)\/)?D-(?<number>\d{3})/u
        .source;

/**
 * Reads the decision sections of `product.md` or a module README, with the
 * status on the badge, the status the line after it says, and the decisions
 * that line names as older or newer.
 */
export function readDecisions(doc: DocType): DecisionType[] {
    const section =
        doc.kind === "product" || doc.kind === "module"
            ? findSection(doc.maskedText, "decisions")
            : undefined;
    if (section === undefined) {
        return [];
    }

    const { start, end } = section;
    const headings = [
        ...doc.maskedText
            .slice(start, end)
            .matchAll(/<h3\b[^>]*\bid="d-(\d{3})"/gu),
    ];

    return headings.map((heading) => {
        const headingStart = start + heading.index;
        const next = doc.maskedText.indexOf("<h3", headingStart + 3);

        return {
            path: doc.path,
            line: lineNumberAt(doc.maskedText, headingStart),
            name: `D-${heading[1]}`,
            key: `${doc.path}#d-${heading[1]}`,
            ...readStatusLine(
                doc,
                doc.maskedText.slice(
                    headingStart,
                    next === -1 || next > end ? end : next,
                ),
            ),
        };
    });
}

/** Reads the badge of a decision and the status line after it. */
function readStatusLine(
    doc: DocType,
    decision: string,
): Pick<
    DecisionType,
    "badgeStatus" | "lineStatus" | "supersedes" | "supersededBy"
> {
    const badge = /<img\b[^>]*\/badge\/STATUS_-_([^?"]+)-[^-?"]+[^>]*>/u.exec(
        decision,
    );
    if (badge === null) {
        return { supersedes: [], supersededBy: [] };
    }

    const [line = ""] = decision
        .slice(badge.index + badge[0].length)
        // The status line ends at a blank line or at the bold **Context.**.
        .split(/\n\s*\n|\*\*/u);
    // The Owner's quoted words may use any of the status words.
    const unquoted = line.replace(/"[^"]*"|“[^”]*”/gu, "");
    const lineStatus = readStatusWord(unquoted);

    return {
        badgeStatus: (badge[1] as string).toLowerCase(),
        ...(lineStatus === undefined ? {} : { lineStatus }),
        supersedes: readReferences("supersedes", unquoted, doc),
        supersededBy: readReferences("superseded\\s+by", unquoted, doc),
    };
}

/**
 * The status a status line says, if any.
 * @decision "superseded for holidays by D-007" leaves a decision accepted, because the rest of it stays in force.
 */
function readStatusWord(line: string): DecisionStatusType | undefined {
    const wholeStatus = line.replace(/\bsuperseded for\b/gu, "");
    for (const status of ["superseded", "cancelled", "accepted"] as const) {
        if (new RegExp(`\\b${status}\\b`, "u").test(wholeStatus)) {
            return status;
        }
    }

    if (/\bproposed\b/u.test(line)) {
        return "proposed";
    }

    return /\bdecided\b/u.test(line) ? "accepted" : undefined;
}

/**
 * The decisions named right after a word; "supersedes the figures of D-004"
 * names none, because D-004 stays in force.
 */
function readReferences(word: string, line: string, doc: DocType): string[] {
    const list = new RegExp(
        `\\b${word}\\s+((?:(?:${REFERENCE.replaceAll(/\?<\w+>/gu, "?:")})(?:\\s*,\\s*|\\s+and\\s+)?)+)`,
        "u",
    ).exec(line)?.[1];

    return [...(list ?? "").matchAll(new RegExp(REFERENCE, "gu"))].map(
        ({ groups = {} }) => {
            const { target, owner, number } = groups;

            return target === undefined
                ? `${toOwnerPath(owner, doc.path)}#d-${number}`
                : resolveTarget(target, doc);
        },
    );
}

/** The page that holds the decisions of an owner, such as `bookmarks/tags`. */
function toOwnerPath(owner: string | undefined, docPath: string): string {
    if (owner === undefined) {
        return docPath;
    }

    return owner === "product"
        ? PRODUCT_PATH
        : `${MODULES_PATH}/${owner}/README.md`;
}

/** The key of the decision a link points at. */
function resolveTarget(target: string, doc: DocType): string {
    const { path, anchor = "" } = resolveLink({
        target,
        docPath: doc.path,
        docsPath: doc.docsPath,
    });

    return `${path}#${anchor}`;
}

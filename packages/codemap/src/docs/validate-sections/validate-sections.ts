import { findSection } from "../../utils/find-section.util.js";
import { lineNumberAt } from "../../utils/line-number.util.js";
import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";
import type { DocType } from "../read-docs/read-docs.type.js";

/** Checks the decision sections and the open questions of `product.md` and the module READMEs. */
export function validateSections(doc: DocType): DocsFindingType[] {
    if (doc.kind !== "product" && doc.kind !== "module") {
        return [];
    }

    return [
        ...checkNumbers({
            doc,
            sectionId: "decisions",
            pattern: /<h3\b.*|^ {0,3}###[ \t].*/gmu,
            readNumber: readDecisionNumber,
            letter: "D",
            problem:
                'the decision heading is not <h3 id="d-<nnn>"> with three digits and the same D-<nnn> in its text',
        }),
        ...checkNumbers({
            doc,
            sectionId: "open-questions",
            pattern: /^[-*] .*/gmu,
            readNumber: (bullet) =>
                /^[-*] (?:🟠|✅) \*\*Q-(\d{3})\b/u.exec(bullet)?.[1],
            letter: "Q",
            problem:
                "the open question does not start with 🟠 or ✅ and a bold Q-<nnn> with three digits",
        }),
    ];
}

/** The number of a decision heading whose id and text agree. */
function readDecisionNumber(heading: string): string | undefined {
    const number = /^<h3\b[^>]*\bid="d-(\d{3})"/u.exec(heading)?.[1];

    return number !== undefined &&
        new RegExp(`>.*\\bD-${number}\\b`, "u").test(heading)
        ? number
        : undefined;
}

/** Finds the entries of a section that have no number, or one used before. */
function checkNumbers(options: {
    doc: DocType;
    sectionId: string;
    pattern: RegExp;
    readNumber: (text: string) => string | undefined;
    letter: "D" | "Q";
    problem: string;
}): DocsFindingType[] {
    const { doc, sectionId, pattern, readNumber, letter, problem } = options;
    const section = findSection(doc.maskedText, sectionId);
    if (section === undefined) {
        return [];
    }

    const findings: DocsFindingType[] = [];
    const used = new Set<string>();

    for (const match of doc.maskedText
        .slice(0, section.end)
        .matchAll(pattern)) {
        if (match.index < section.start) {
            continue;
        }

        const line = lineNumberAt(doc.maskedText, match.index);
        const number = readNumber(match[0]);
        if (number === undefined) {
            findings.push({ path: doc.path, line, message: problem });
        } else if (used.has(number)) {
            findings.push({
                path: doc.path,
                line,
                message: `the number ${letter}-${number} is used twice`,
            });
        } else {
            used.add(number);
        }
    }

    return findings;
}

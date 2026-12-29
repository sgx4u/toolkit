import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";
import type { DecisionType } from "../read-decisions/read-decisions.type.js";

/**
 * Checks every decision's status: the badge and the line after it say the same,
 * and a decision that supersedes another, or is superseded by one, names an
 * existing decision that says the same back.
 */
export function checkDecisionBadges(
    decisions: readonly DecisionType[],
): DocsFindingType[] {
    const byKey = new Map(
        decisions.map((decision) => [decision.key, decision]),
    );

    return decisions.flatMap((decision) =>
        [...checkStatus(decision), ...checkSuperseding(decision, byKey)].map(
            (message) => ({
                path: decision.path,
                line: decision.line,
                message: `${decision.name} ${message}`,
            }),
        ),
    );
}

/** Compares the status on the badge with the one on the status line. */
function checkStatus(decision: DecisionType): string[] {
    const { badgeStatus, lineStatus, supersededBy } = decision;
    if (badgeStatus === undefined) {
        return ["has no status badge"];
    }
    if (lineStatus === undefined) {
        return [
            "has no status after its badge; write when it was proposed, decided or cancelled",
        ];
    }

    return [
        ...(badgeStatus === lineStatus
            ? []
            : [
                  `has the status badge "${badgeStatus}", and its status line says "${lineStatus}"`,
              ]),
        ...((badgeStatus === "superseded" || lineStatus === "superseded") &&
        supersededBy.length === 0
            ? [
                  "is superseded, and its status line does not say by which decision",
              ]
            : []),
    ];
}

/**
 * Checks that each decision this one replaces, or is replaced by, says so too.
 */
function checkSuperseding(
    decision: DecisionType,
    byKey: ReadonlyMap<string, DecisionType>,
): string[] {
    const check = (
        keys: readonly string[],
        says: string,
        back: "supersedes" | "supersededBy",
        answer: string,
    ): string[] =>
        keys.flatMap((key) => {
            const other = byKey.get(key);
            if (other === undefined) {
                return [`${says} ${key}, and there is no such decision`];
            }

            return other[back].includes(decision.key)
                ? []
                : [`${says} ${key}, which does not say it ${answer}`];
        });

    return [
        ...check(
            decision.supersedes,
            "supersedes",
            "supersededBy",
            `is superseded by ${decision.name}`,
        ),
        ...check(
            decision.supersededBy,
            "is superseded by",
            "supersedes",
            `supersedes ${decision.name}`,
        ),
    ];
}

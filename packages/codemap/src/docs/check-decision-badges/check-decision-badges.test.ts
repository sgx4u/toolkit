import { describe, expect, it } from "vitest";
import type { DecisionType } from "../read-decisions/read-decisions.type.js";
import { checkDecisionBadges } from "./check-decision-badges.js";

function decision(options: Partial<DecisionType>): DecisionType {
    return {
        path: "p.md",
        line: 1,
        name: "D-001",
        key: "p.md#d-001",
        badgeStatus: "accepted",
        lineStatus: "accepted",
        supersedes: [],
        supersededBy: [],
        ...options,
    };
}

const messages = (...decisions: DecisionType[]): string[] =>
    checkDecisionBadges(decisions).map(({ message }) => message);

describe("checkDecisionBadges", () => {
    it("accepts two decisions that name each other", () => {
        expect(
            messages(
                decision({
                    badgeStatus: "superseded",
                    lineStatus: "superseded",
                    supersededBy: ["p.md#d-002"],
                }),
                decision({
                    name: "D-002",
                    key: "p.md#d-002",
                    supersedes: ["p.md#d-001"],
                }),
            ),
        ).toEqual([]);
    });

    it("reports a missing badge, a line without a status, and a superseded decision without a successor", () => {
        const noBadge = decision({});
        delete noBadge.badgeStatus;
        const noLine = decision({});
        delete noLine.lineStatus;
        expect(
            messages(
                noBadge,
                noLine,
                decision({
                    badgeStatus: "superseded",
                    lineStatus: "superseded",
                }),
            ),
        ).toEqual([
            "D-001 has no status badge",
            "D-001 has no status after its badge; write when it was proposed, decided or cancelled",
            "D-001 is superseded, and its status line does not say by which decision",
        ]);
    });

    it("reports a named decision that does not exist or does not answer", () => {
        expect(
            messages(
                decision({ supersedes: ["p.md#d-002", "p.md#d-009"] }),
                decision({ name: "D-002", key: "p.md#d-002" }),
            ),
        ).toEqual([
            "D-001 supersedes p.md#d-002, which does not say it is superseded by D-001",
            "D-001 supersedes p.md#d-009, and there is no such decision",
        ]);
    });
});

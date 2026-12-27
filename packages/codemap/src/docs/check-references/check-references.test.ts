import { describe, expect, it } from "vitest";
import type { DocReferencesType } from "../collect-references/collect-references.type.js";
import type { GraphIdsType } from "../read-graph-ids/read-graph-ids.type.js";
import { checkReferences } from "./check-references.js";

const noGraph: GraphIdsType = {
    ids: new Set(),
    packagePaths: undefined,
};

function reference(options: Partial<DocReferencesType>): DocReferencesType {
    return { path: "page.md", dependsOn: [], links: [], graph: [], ...options };
}

async function check(
    references: DocReferencesType[],
    graphIds: GraphIdsType = noGraph,
): ReturnType<typeof checkReferences> {
    return checkReferences({
        references,
        pathExists: (path) => Promise.resolve(path === "brain/README.md"),
        graphIds,
    });
}

describe("checkReferences", () => {
    it("reports a cycle of two tasks once, at its first task", async () => {
        const { findings } = await check([
            reference({
                path: "b.md",
                taskId: "x/T-002",
                dependsOn: ["x/T-001"],
            }),
            reference({
                path: "a.md",
                taskId: "x/T-001",
                dependsOn: ["x/T-002"],
            }),
        ]);

        expect(findings).toEqual([
            {
                path: "a.md",
                message:
                    '"depends_on" goes round in a circle: x/T-001 → x/T-002 → x/T-001',
            },
        ]);
    });

    it("looks up a link without its anchor", async () => {
        const { findings } = await check([
            reference({ links: ["brain/README.md#rules", "#rules", "x.md"] }),
        ]);
        expect(findings.map(({ message }) => message)).toEqual([
            '"links" names #rules, which does not exist in the docs folder',
            '"links" names x.md, which does not exist in the docs folder',
        ]);
    });

    it("checks graph ids inside the mapped packages only, and counts the rest", async () => {
        const graphIds: GraphIdsType = {
            ...noGraph,
            ids: new Set(["dir:packages/a/src", "pkg:a"]),
            packagePaths: ["packages/a"],
        };
        const { findings, notices } = await check(
            [
                reference({
                    graph: [
                        "dir:packages/a/src",
                        "pkg:a",
                        "pkg:b",
                        "dir:packages/a/lib",
                        "packages/a/src/x.ts#run",
                        "dir:packages/ab",
                        "route:GET /x",
                    ],
                }),
            ],
            graphIds,
        );

        expect(
            findings.map(({ message }) => message.split(/[ ,]which/u)[0]),
        ).toEqual([
            '"graph" names pkg:b,',
            '"graph" names dir:packages/a/lib,',
            '"graph" names packages/a/src/x.ts#run,',
            '"graph" names route:GET /x,',
        ]);
        expect(notices).toEqual([
            "1 graph id was not checked, because the config maps no package there",
        ]);
        expect(
            (await check([reference({ graph: ["dir:a", "dir:b"] })], graphIds))
                .notices,
        ).toEqual([
            "2 graph ids were not checked, because the config maps no package there",
        ]);
    });

    it("says nothing about the graph when no page names an id", async () => {
        expect(await check([reference({})])).toEqual({
            findings: [],
            notices: [],
        });
    });
});

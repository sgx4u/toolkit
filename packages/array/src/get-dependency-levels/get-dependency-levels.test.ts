import { describe, expect, it } from "vitest";
import { getDependencyLevels } from "./get-dependency-levels.js";

type TaskType = { id: string; needs: string[] };

/** Runs the function on tasks written as `{ id: needs }` and returns ids. */
function getLevelIds(tasks: Record<string, string[]>): {
    levels: string[][];
    blocked: string[];
} {
    const { levels, blocked } = getDependencyLevels<TaskType>({
        array: Object.entries(tasks).map(([id, needs]) => ({ id, needs })),
        by: "id",
        dependsOn: (task) => task.needs,
    });
    const readId = (task: TaskType): string => task.id;

    return {
        levels: levels.map((level) => level.map(readId)),
        blocked: blocked.map(readId),
    };
}

describe("getDependencyLevels", () => {
    it("puts each item in the earliest level it can be in", () => {
        expect(
            getLevelIds({
                e2e: ["web", "api"],
                web: ["lib"],
                api: ["lib", "config"],
                lib: [],
                config: [],
                docs: ["config"],
            }),
        ).toEqual({
            levels: [["lib", "config"], ["web", "api", "docs"], ["e2e"]],
            blocked: [],
        });
    });

    it("keeps input order inside a level", () => {
        expect(
            getLevelIds({ c: ["z"], b: ["y"], z: [], y: [] }).levels,
        ).toEqual([
            ["z", "y"],
            ["c", "b"],
        ]);
    });

    it("lists a cycle and what waits for it as blocked", () => {
        expect(
            getLevelIds({
                a: ["b"],
                b: ["a"],
                after: ["a"],
                self: ["self"],
                free: [],
                late: ["free"],
            }),
        ).toEqual({
            levels: [["free"], ["late"]],
            blocked: ["a", "b", "after", "self"],
        });
    });

    it("ignores an unknown key and counts a repeated one once", () => {
        expect(getLevelIds({ a: ["missing"], b: ["a", "a"] })).toEqual({
            levels: [["a"], ["b"]],
            blocked: [],
        });
    });

    it("takes the first of two items that share a key", () => {
        const array = [
            { id: "x", place: 1, needs: [] },
            { id: "x", place: 2, needs: ["y"] },
            { id: "y", place: 3, needs: ["x"] },
        ];
        const { levels } = getDependencyLevels({
            array,
            by: "id",
            dependsOn: (item) => item.needs,
        });

        expect(levels.map((level) => level.map(({ place }) => place))).toEqual([
            [1],
            [3],
            [2],
        ]);
    });

    it("handles a chain of 100,000 items", () => {
        const { levels } = getDependencyLevels({
            array: Array.from({ length: 100_000 }, (_, index) => index),
            by: (item) => item,
            dependsOn: (item) => [item - 1],
        });

        expect(levels).toHaveLength(100_000);
    });

    it("returns no levels for an empty array", () => {
        expect(getLevelIds({})).toEqual({ levels: [], blocked: [] });
    });
});

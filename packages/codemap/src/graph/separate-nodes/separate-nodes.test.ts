import { describe, expect, it } from "vitest";
import { separateNodes } from "./separate-nodes.js";

const box = { width: 100, height: 40 };

function countOverlaps(points: Array<{ x: number; y: number }>): number {
    return points.flatMap((right, index) =>
        points
            .slice(0, index)
            .filter(
                (left) =>
                    Math.abs(left.x - right.x) < box.width &&
                    Math.abs(left.y - right.y) < box.height,
            ),
    ).length;
}

describe("separateNodes", () => {
    it("leaves nodes alone that do not touch", () => {
        const points = [
            { x: 0, y: 0 },
            { x: 100, y: 0 },
            { x: 0, y: 40 },
        ];

        expect(separateNodes(points, box)).toEqual(points);
    });

    it("pushes a pair apart along the shorter way", () => {
        expect(
            separateNodes(
                [
                    { x: 0, y: 0 },
                    { x: 90, y: 0 },
                ],
                box,
            ),
        ).toEqual([
            { x: -5.5, y: 0 },
            { x: 95.5, y: 0 },
        ]);
    });

    it("separates nodes that all start in one place, the same way each time", () => {
        const points = Array.from({ length: 60 }, () => ({ x: 3, y: 3 }));
        const separated = separateNodes(points, box);
        expect(countOverlaps(separated)).toBe(0);
        expect(separateNodes(points, box)).toEqual(separated);
        expect(points[0]).toEqual({ x: 3, y: 3 });
    });
});

import { describe, expect, it, vi } from "vitest";
import { randomVectors } from "../utils/random-vectors.util.js";
import { clusterVectors } from "./cluster-vectors.js";

const getVector = (vector: number[]) => vector;

describe("clusterVectors", () => {
    it("splits into clusters, the largest first", () => {
        expect(
            clusterVectors({
                items: [
                    [0, 1],
                    [1, 0],
                    [1, 0],
                ],
                getVector,
                count: 2,
            }),
        ).toEqual([
            {
                items: [
                    [1, 0],
                    [1, 0],
                ],
                centroid: [1, 0],
            },
            { items: [[0, 1]], centroid: [0, 1] },
        ]);
    });

    it("finds well separated directions for any seed", () => {
        const items = [0, 1, 2].flatMap((axis) =>
            randomVectors(axis + 20, 20, 3).map((noise) =>
                noise.map((value, at) =>
                    at === axis ? 1 + value * 0.05 : value * 0.05,
                ),
            ),
        );
        for (const seed of [0, 1, "a", "b"]) {
            const clusters = clusterVectors({
                items,
                getVector,
                count: 3,
                seed,
            });
            expect(clusters.map((cluster) => cluster.items.length)).toEqual([
                20, 20, 20,
            ]);
        }
    });

    it("gives the same clusters for the same seed", () => {
        const options = {
            items: randomVectors(30, 100, 5),
            getVector,
            count: 6,
            seed: 4,
        };
        const clusters = clusterVectors(options);
        expect(clusterVectors(options)).toEqual(clusters);
        expect(clusters.flatMap((cluster) => cluster.items)).toHaveLength(100);
    });

    it("ends each item in its most alike cluster", () => {
        const clusters = clusterVectors({
            items: randomVectors(31, 80, 4),
            getVector,
            count: 4,
        });
        const dot = (a: number[], b: number[]) =>
            a.reduce((sum, value, at) => sum + value * b[at]!, 0);
        for (const cluster of clusters) {
            for (const item of cluster.items) {
                const best = Math.max(
                    ...clusters.map((other) => dot(item, other.centroid)),
                );
                expect(dot(item, cluster.centroid)).toBeCloseTo(best, 10);
            }
        }
    });

    it("makes no more clusters than there are different vectors", () => {
        expect(
            clusterVectors({
                items: [
                    [1, 2],
                    [1, 2],
                    [1, 2],
                ],
                getVector,
                count: 5,
            }),
        ).toHaveLength(1);
        expect(clusterVectors({ items: [], getVector, count: 2 })).toEqual([]);
    });

    it("stops after maximumIterations", () => {
        const clusters = clusterVectors({
            items: randomVectors(32, 50, 3),
            getVector,
            count: 5,
            maximumIterations: 1,
        });
        expect(clusters.flatMap((cluster) => cluster.items)).toHaveLength(50);
    });

    it.each([
        [{ count: 0 }],
        [{ count: 1.5 }],
        [{ count: Number.POSITIVE_INFINITY }],
        [{ count: 1, maximumIterations: 0 }],
        [{ count: 1, items: [[1], [1, 2]] }],
    ])("throws for %o", (options) => {
        expect(() =>
            clusterVectors({ items: [[1]], getVector, ...options }),
        ).toThrow(RangeError);
    });

    it("makes one cluster of zero vectors for a huge count", () => {
        const items = Array.from({ length: 5_000 }, () => [0, 0]);
        const clusters = clusterVectors({
            items,
            getVector,
            count: Number.MAX_SAFE_INTEGER,
        });
        expect(clusters).toHaveLength(1);
        expect(clusters[0]!.centroid).toEqual([0, 0]);
    });

    it("gives no centre of its own to a zero vector", () => {
        const clusters = clusterVectors({
            items: [
                [1, 0],
                [0, 0],
                [0, 0],
                [0, 1],
            ],
            getVector,
            count: Number.MAX_SAFE_INTEGER,
        });
        expect(clusters.map((cluster) => cluster.items.length)).toEqual([3, 1]);
    });

    it("gives a zero centroid to vectors that cancel out", () => {
        const [cluster] = clusterVectors({
            items: [
                [1, 0],
                [-1, 0],
            ],
            getVector,
            count: 1,
        });
        expect(cluster!.centroid).toEqual([0, 0]);
    });

    it("passes only the item to getVector", () => {
        const read = vi.fn(getVector);
        clusterVectors({ items: [[1]], getVector: read, count: 1 });
        expect(read.mock.calls).toEqual([[[1]]]);
    });
});

import { createSeededRandom } from "@sgx4u/number";
import { describe, expect, it } from "vitest";
import { createBestList } from "./best.util.js";

describe("createBestList", () => {
    it("agrees with a full sort, ties by position", () => {
        const random = createSeededRandom("best");
        for (const count of [1, 2, 5, 40, Number.POSITIVE_INFINITY]) {
            const scores = Array.from({ length: 30 }, () =>
                Math.floor(random() * 6),
            );
            const best = createBestList(count);
            scores.forEach((score, position) => best.offer(position, score));

            const sorted = scores
                .map((score, position) => ({ position, score }))
                .sort((a, b) => b.score - a.score || a.position - b.position);
            expect(best.take()).toEqual(sorted.slice(0, count));
        }
    });
});

import { describe, expect, it } from "vitest";
import { hasCircularReference } from "./has-circular-reference.js";

describe("hasCircularReference", () => {
    it("finds a value inside itself", () => {
        const node: { self?: unknown } = {};
        node.self = node;
        const map = new Map<string, unknown>();
        map.set("list", [new Set([map])]);

        expect(hasCircularReference(node)).toBe(true);
        expect(hasCircularReference(map)).toBe(true);
    });

    it("allows a value that appears twice", () => {
        const shared = {};

        expect(hasCircularReference(Object.freeze([shared, shared]))).toBe(
            false,
        );
        expect(hasCircularReference(1)).toBe(false);
        expect(hasCircularReference(null)).toBe(false);
    });

    it("reads the own properties of a class instance given whole", () => {
        class Node {
            next: unknown;
        }
        const node = new Node();

        expect(hasCircularReference(node)).toBe(false);
        node.next = [node];
        expect(hasCircularReference(node)).toBe(true);
        expect(hasCircularReference({ node })).toBe(false);
    });

    it("searches a nested Map and Set", () => {
        const byMap: Record<string, unknown> = {};
        byMap["map"] = new Map([["back", byMap]]);
        const bySet: Record<string, unknown> = {};
        bySet["set"] = new Set([bySet]);

        expect(hasCircularReference(byMap)).toBe(true);
        expect(hasCircularReference(bySet)).toBe(true);
    });
});

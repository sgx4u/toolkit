import { describe, expect, it } from "vitest";
import { planWalk } from "./walk-plan.util.js";

type NodeType = { name: string; next: NodeType[] };

/** Lists the names in the order a tracked walk enters them. */
function listEntered(root: NodeType): string[] {
    const plan = planWalk(root, ({ next }) => next);
    const entered: string[] = [];
    visit(root);
    return entered;

    function visit(node: NodeType, holder?: NodeType): void {
        if (!plan.enter(node, holder)) return;

        entered.push(node.name);
        for (const child of node.next) visit(child, node);
    }
}

const node = (name: string): NodeType => ({ name, next: [] });

describe("planWalk", () => {
    it("enters an object held twice without a loop twice", () => {
        const [root, shared] = [node("root"), node("shared")];
        root.next = [shared, shared];

        expect(listEntered(root)).toEqual(["root", "shared", "shared"]);
    });

    it("enters an object once when its walk is cut at 500 levels", () => {
        const [root, short, shared] = [
            node("root"),
            node("short"),
            node("shared"),
        ];
        let last = shared;
        for (let level = 0; level < 600; level += 1) {
            last.next = [node("link")];
            last = last.next[0]!;
        }
        root.next = [short, shared, short, shared];
        const entered = listEntered(root);

        // 500 levels from the root down, and `short` at its two places.
        expect(entered).toHaveLength(502);
        expect(entered.filter((name) => name === "short")).toHaveLength(2);
        expect(entered.filter((name) => name === "shared")).toHaveLength(1);
    });

    it("enters each object of a loop once", () => {
        const [a, b, c] = [node("a"), node("b"), node("c")];
        a.next = [b, c, b];
        b.next = [a];
        c.next = [b];

        // `c` is on a loop through `b`, which leads back to the open `a`.
        expect(listEntered(a)).toEqual(["a", "b", "c"]);
    });

    it("enters each object of two joined loops once", () => {
        const [a, b, c, d] = ["a", "b", "c", "d"].map(node);
        a!.next = [b!, d!, d!];
        b!.next = [c!, a!];
        c!.next = [b!];
        d!.next = [c!];

        // `c` leads back to `b`, which leads back to `a`, and `d` leads to `c`.
        expect(listEntered(a!)).toEqual(["a", "b", "c", "d"]);
    });

    it("enters an object of a loop from the one that holds it nearest the root", () => {
        const [root, far, a, b] = ["root", "far", "a", "b"].map(node);
        root!.next = [far!, b!];
        far!.next = [a!];
        a!.next = [b!];
        b!.next = [a!];

        // `far` and `b` both hold `a` at the same distance, and `far` comes first.
        expect(listEntered(root!)).toEqual(["root", "far", "a", "b"]);

        far!.next = [node("step")];
        far!.next[0]!.next = [a!];
        expect(listEntered(root!)).toEqual(["root", "far", "step", "b", "a"]);
    });

    it("enters an object that only points into a finished loop each time", () => {
        const [root, a, b, outer] = ["root", "a", "b", "outer"].map(node);
        a!.next = [b!];
        b!.next = [a!];
        outer!.next = [a!];
        root!.next = [a!, outer!, outer!];

        expect(listEntered(root!)).toEqual([
            "root",
            "a",
            "b",
            "outer",
            "outer",
        ]);
    });
});

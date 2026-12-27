import { describe, expect, it } from "vitest";
import type { DocType } from "../read-docs/read-docs.type.js";
import { listLinkedModules, orderModules } from "./order-modules.js";

function page(
    kind: "brain" | "module",
    modulePath: string,
    text = "",
): DocType {
    return {
        kind,
        path:
            kind === "brain"
                ? "brain/README.md"
                : `brain/modules/${modulePath}/README.md`,
        modulePath,
        text,
        maskedText: text,
        docsPath: "docs",
        frontmatter: { kind: "frontmatter", values: {} },
    };
}

const brain = page(
    "brain",
    "",
    '<h2 id="modules">Modules</h2>\n1. [z](./modules/z/README.md), with [z/b](./modules/z/b/README.md)\n2. [m](./modules/m/README.md) and [again](./modules/z/README.md)\n<h2 id="rules">Rules</h2>\n[k](./modules/k/README.md)',
);

describe("orderModules", () => {
    it("follows the lists, a module before its sub-modules, and puts unlisted ones last by name", () => {
        expect(
            orderModules([
                brain,
                page("module", "a"),
                page("module", "k"),
                page("module", "m"),
                page(
                    "module",
                    "z",
                    '<h2 id="sub-modules">Sub</h2>\n- [z/c](./c/README.md)\n- [z/b](./b/README.md)',
                ),
                page("module", "z/a"),
                page("module", "z/b"),
                page("module", "z/c"),
                page("module", "z/c/x"),
            ]),
        ).toEqual(["z", "z/c", "z/c/x", "z/b", "z/a", "m", "a", "k"]);
    });

    it("sorts by name without any list", () => {
        expect(
            orderModules([page("module", "b"), page("module", "a")]),
        ).toEqual(["a", "b"]);
    });
});

describe("listLinkedModules", () => {
    it("lists each linked README of the section once, and no other link", () => {
        expect(listLinkedModules(brain, "modules")).toEqual(["z", "z/b", "m"]);
        expect(
            listLinkedModules(
                page(
                    "brain",
                    "",
                    '<h2 id="modules">M</h2> [a](../GUIDE.md) [b](x)',
                ),
                "modules",
            ),
        ).toEqual([]);
        expect(listLinkedModules(undefined, "modules")).toEqual([]);
        expect(listLinkedModules(brain, "nowhere")).toEqual([]);
    });
});

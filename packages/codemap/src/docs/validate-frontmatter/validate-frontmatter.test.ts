import { describe, expect, it } from "vitest";
import type { DocType } from "../read-docs/read-docs.type.js";
import {
    listFrontmatterProblems,
    validateFrontmatter,
} from "./validate-frontmatter.js";

const task = {
    id: "a/b/T-003",
    title: "A title",
    type: "task",
    status: "done",
    depends_on: [],
    links: [],
    graph: [],
    branch: "task/a-b-T-003",
    pr: 12,
    created: "2024-02-29",
    updated: "2026-12-01",
};

function validate(values: Record<string, unknown>): string[] {
    const doc: DocType = {
        kind: "task",
        path: "brain/modules/a/b/T-003-x.md",
        modulePath: "a/b",
        taskNumber: "003",
        text: "",
        maskedText: "",
        docsPath: "docs",
        frontmatter: { kind: "frontmatter", values },
    };
    return validateFrontmatter(doc);
}

describe("validateFrontmatter", () => {
    it("accepts a number or a URL for pr, and any recorded branch on a done task", () => {
        expect(validate(task)).toEqual([]);
        expect(
            validate({
                ...task,
                pr: "https://github.com/a/b/pull/12",
                branch: "task/a-b-T-003-follow-up",
            }),
        ).toEqual([]);
    });

    it("rejects wrong types, an unknown key and an unknown branch", () => {
        expect(
            validate({
                ...task,
                status: "todo",
                title: "",
                type: "module",
                depends_on: "a/T-001",
                links: [1],
                branch: "feature/x",
                pr: -1,
                updated: null,
                owner: "me",
            }),
        ).toEqual([
            '"title" must be text, not ""',
            '"type" must be "task", not "module"',
            '"depends_on" must be a list of text, not "a/T-001"',
            '"links" must be a list of text, not [1]',
            '"branch" must be null or "task/a-b-T-003", not "feature/x"',
            '"pr" must be null, a pull request number or its URL, not -1',
            '"updated" must be a date written YYYY-MM-DD, not null',
            'the frontmatter key "owner" is not known here',
        ]);
    });

    it("shortens a long value", () => {
        expect(validate({ ...task, created: "x".repeat(200) })[0]).toMatch(
            /\.\.\.$/u,
        );
    });

    it("names the key of each problem, so a caller never reads the message", () => {
        const doc: DocType = {
            kind: "task",
            path: "brain/modules/a/b/T-003-x.md",
            modulePath: "a/b",
            taskNumber: "003",
            text: "",
            maskedText: "",
            docsPath: "docs",
            frontmatter: {
                kind: "frontmatter",
                values: {
                    ...task,
                    title: "",
                    owner: 1,
                    pr: null,
                    links: undefined,
                },
            },
        };
        expect(listFrontmatterProblems(doc).map(({ key }) => key)).toEqual([
            "title",
            "links",
            "owner",
            "pr",
        ]);
        expect(
            listFrontmatterProblems(doc).map(({ message }) => message),
        ).toEqual(validateFrontmatter(doc));
        expect(
            listFrontmatterProblems({
                ...doc,
                frontmatter: { kind: "problem", message: "m" },
            }),
        ).toEqual([{ key: undefined, message: "m" }]);
    });

    it("lets a page leave out graph and pr", () => {
        const { graph: _graph, pr: _pr, ...bare } = task;
        expect(validate(bare)).toEqual([]);
    });
});

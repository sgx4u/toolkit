import { describe, expect, it } from "vitest";
import {
    createLinkTargetState,
    readLinkDefinition,
    readLinkTarget,
} from "./link-target.util.js";

/** Reads the target that starts `text`. */
function read(text: string): ReturnType<typeof readLinkTarget> {
    return readLinkTarget(text, 0, createLinkTargetState(text));
}

describe("readLinkTarget", () => {
    it("reads the address and the title as written", () => {
        expect(read('(</a b> "x \\" y") end')).toEqual({
            address: "/a b",
            start: 1,
            end: 7,
            title: 'x \\" y',
            next: 17,
        });
    });

    it.each([
        "(/a",
        "(a(b )",
        "(a\u0001b)",
        '(/a "t)',
        `(${"(".repeat(33)}${")".repeat(33)})`,
    ])("reads no target in %j", (text) => {
        expect(read(text)).toBeUndefined();
    });

    it("reads an earlier title after a later one is not closed", () => {
        const text = '(/a "t") (/b "u)';
        const state = createLinkTargetState(text);

        expect(readLinkTarget(text, 9, state)).toBeUndefined();
        expect(readLinkTarget(text, 0, state)?.title).toBe("t");
    });
});

describe("readLinkDefinition", () => {
    const define = (text: string): ReturnType<typeof readLinkDefinition> =>
        readLinkDefinition(text, 0, createLinkTargetState(text));

    it("gives the address and the title as written, with their place", () => {
        expect(define('[a]: <b c>\n"d\\"e"\nnext')).toEqual({
            label: "a",
            url: "b c",
            title: 'd\\"e',
            start: 5,
            end: 10,
            next: 18,
        });
    });

    it("leaves a line that is no title for the text after it", () => {
        expect(define('[a]: /b\n"t" x')).toMatchObject({
            title: undefined,
            next: 8,
        });
    });

    it.each([
        "[Note]: save your work",
        "[^1]: a",
        "[ ]: a",
        "[a] : b",
        "[a]:",
        "[a]: )",
        "[a]: b)c",
        "[a]: <b",
        '[a]: b "t" x',
        '[a]: <b>"t"',
    ])("reads no definition in %j", (text) => {
        expect(define(text)).toBeUndefined();
    });
});

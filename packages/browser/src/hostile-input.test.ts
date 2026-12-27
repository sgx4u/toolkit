import { describe, expect, it, vi } from "vitest";
import {
    formatShortcut,
    listenForShortcuts,
    matchesShortcut,
    parseShortcut,
    saveFile,
} from "./index.js";

/** Long and odd texts, where a shortcut from a settings page could stand. */
const texts = [
    "+".repeat(100_000),
    "ctrl+".repeat(20_000),
    "a ".repeat(50_000),
    " ".repeat(100_000),
    "a".repeat(100_000),
    "\uD800",
    "\u0000",
    "__proto__",
    "\r\n",
];
const event = {
    key: "k",
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
};

describe("hostile input", () => {
    it.each(texts)("answers in time for %#", (text) => {
        const started = performance.now();
        const presses = parseShortcut(text);
        const calls = [
            () => formatShortcut({ shortcut: text }),
            () => matchesShortcut({ event, shortcut: text }),
        ];
        if (presses === undefined) {
            for (const call of calls) expect(call).toThrow(RangeError);
        } else {
            expect(calls[0]!()).toBeTypeOf("string");
        }
        expect(
            matchesShortcut({ event: { ...event, key: text }, shortcut: "k" }),
        ).toBe(false);
        expect(performance.now() - started).toBeLessThan(2000);
    });
});

describe("many shortcuts", () => {
    it("listens and answers in time", () => {
        const ran: number[] = [];
        const target = new EventTarget();
        const names = Array.from({ length: 1000 }, (_, index) =>
            String.fromCodePoint(0x4e00 + index),
        );
        const started = performance.now();
        const stop = listenForShortcuts({
            shortcuts: Object.fromEntries(
                names.map((name, index) => [name, () => ran.push(index)]),
            ),
            target,
        });
        target.dispatchEvent(
            Object.assign(new Event("keydown"), { ...event, key: names[999] }),
        );
        stop();

        expect(ran).toEqual([999]);
        expect(performance.now() - started).toBeLessThan(2000);
    });
});

describe("without a page", () => {
    it("throws where a page is needed", () => {
        expect(() => listenForShortcuts({ shortcuts: {} })).toThrow(
            ReferenceError,
        );
        const createObjectURL = vi.spyOn(URL, "createObjectURL");
        expect(() => saveFile({ data: "a", name: "a.txt" })).toThrow(
            ReferenceError,
        );
        // Data under a URL that nothing frees would stay in memory.
        expect(createObjectURL).not.toHaveBeenCalled();
    });
});

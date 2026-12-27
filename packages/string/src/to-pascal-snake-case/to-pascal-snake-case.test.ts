import { describe, expect, it } from "vitest";
import { toPascalSnakeCase } from "./to-pascal-snake-case.js";

describe("toPascalSnakeCase", () => {
    it("matches every example", () => {
        expect(toPascalSnakeCase("foo bar")).toBe("Foo_Bar");
        expect(toPascalSnakeCase("XMLHttpRequest")).toBe("Xml_Http_Request");
        expect(
            toPascalSnakeCase({
                text: "userID",
                keepConsecutiveUppercase: true,
            }),
        ).toBe("User_ID");
    });

    it("honors merged digits", () => {
        expect(toPascalSnakeCase("fooBar")).toBe("Foo_Bar");
        expect(toPascalSnakeCase("userID")).toBe("User_Id");
        expect(
            toPascalSnakeCase({
                text: "V1.2",
                mergeAmbiguousCharacters: true,
            }),
        ).toBe("V1_2");
        expect(toPascalSnakeCase("")).toBe("");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(toPascalSnakeCase("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(toPascalSnakeCase("e\u0301")).toBe("E\u0301");
        expect(toPascalSnakeCase("foo\r\nbar")).toBe("Foo_Bar");
        expect(toPascalSnakeCase("\uD800a")).toBe("\uD800_A");
        expect(toPascalSnakeCase("مرحبا")).toBe("مرحبا");
        expect(toPascalSnakeCase("你好")).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(toPascalSnakeCase({ text: "i", locale: "en_US" })).toBe("I");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "foo bar" });

        expect(toPascalSnakeCase(input)).toBe("Foo_Bar");
        expect(input).toEqual({ text: "foo bar" });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a-".repeat(50_000);
        const started = Date.now();
        expect(toPascalSnakeCase(hostile).startsWith("A_A")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

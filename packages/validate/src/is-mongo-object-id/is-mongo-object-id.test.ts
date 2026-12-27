import { describe, expect, it } from "vitest";
import { isMongoObjectId } from "./is-mongo-object-id.js";

describe("isMongoObjectId", () => {
    it("matches every documented example", () => {
        expect(isMongoObjectId("507f1f77bcf86cd799439011")).toBe(true);
        expect(isMongoObjectId("abc")).toBe(false);
    });

    it("accepts either case and rejects the wrong length", () => {
        expect(isMongoObjectId("507F1F77BCF86CD799439011")).toBe(true);
        expect(isMongoObjectId("507f1f77bcf86cd79943901")).toBe(false);
        expect(isMongoObjectId("507f1f77bcf86cd799439011a")).toBe(false);
        expect(isMongoObjectId("507f1f77bcf86cd79943901g")).toBe(false);
    });

    it("covers empty text, emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isMongoObjectId("")).toBe(false);
        expect(isMongoObjectId("👨‍👩‍👧")).toBe(false);
        expect(isMongoObjectId("e\u0301")).toBe(false);
        expect(isMongoObjectId("مرحبا")).toBe(false);
        expect(isMongoObjectId("你好")).toBe(false);
        expect(isMongoObjectId("507f1f77bcf86cd799439011\r\n")).toBe(false);
        expect(isMongoObjectId("\uD800")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isMongoObjectId("a".repeat(100_000))).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

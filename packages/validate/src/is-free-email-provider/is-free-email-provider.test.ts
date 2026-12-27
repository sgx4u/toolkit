import { describe, expect, it } from "vitest";
import { isFreeEmailProvider } from "./is-free-email-provider.js";

describe("isFreeEmailProvider", () => {
    it("accepts a free consumer mailbox", () => {
        expect(isFreeEmailProvider("user@gmail.com")).toBe(true);
        expect(isFreeEmailProvider("User@Mail.ru")).toBe(true);
        expect(isFreeEmailProvider("user@yahoo.com")).toBe(true);
        expect(isFreeEmailProvider("user@outlook.com")).toBe(true);
        expect(isFreeEmailProvider("user@proton.me")).toBe(true);
        expect(isFreeEmailProvider("user@sub.gmail.com")).toBe(true);
    });

    it("rejects a work domain, a disposable-only domain and a refused address", () => {
        expect(isFreeEmailProvider("user@company.com")).toBe(false);
        expect(isFreeEmailProvider("user@mailinator.com")).toBe(false);
        expect(isFreeEmailProvider("not-an-email")).toBe(false);
        expect(isFreeEmailProvider("")).toBe(false);
        expect(isFreeEmailProvider("user@fastmail.com")).toBe(false);
        expect(isFreeEmailProvider("user@posteo.de")).toBe(false);
    });

    it("accepts a domain that is both free and disposable", () => {
        expect(isFreeEmailProvider("user@wshu.net")).toBe(true);
    });
});

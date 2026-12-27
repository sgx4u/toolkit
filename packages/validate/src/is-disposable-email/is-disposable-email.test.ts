import { describe, expect, it } from "vitest";
import { disposableEmailDomains } from "../data/disposable-email-domains.data.js";
import { isDisposableEmail } from "./is-disposable-email.js";

describe("isDisposableEmail", () => {
    it("accepts a listed domain and a subdomain of one", () => {
        expect(isDisposableEmail("user@mailinator.com")).toBe(true);
        expect(isDisposableEmail("user@MAILINATOR.COM")).toBe(true);
        expect(isDisposableEmail("user@foo.mailinator.com")).toBe(true);
        expect(isDisposableEmail("user@guerrillamail.com")).toBe(true);
    });

    it("rejects a lasting mailbox, a refused address and empty text", () => {
        expect(isDisposableEmail("user@gmail.com")).toBe(false);
        expect(isDisposableEmail("user@company.com")).toBe(false);
        expect(isDisposableEmail("not-an-email")).toBe(false);
        expect(isDisposableEmail("")).toBe(false);
        expect(isDisposableEmail("user@mailinator.com.example.com")).toBe(
            false,
        );
    });

    it("agrees with a walk of the shipped list", () => {
        const listed = new Set(disposableEmailDomains.split("\n"));
        expect(listed.has("mailinator.com")).toBe(true);
        expect(isDisposableEmail("a@mailinator.com")).toBe(
            listed.has("mailinator.com"),
        );
        expect(isDisposableEmail("a@gmail.com")).toBe(listed.has("gmail.com"));
    });

    it("can agree with isFreeEmailProvider when a domain is on both lists", () => {
        expect(isDisposableEmail("user@wshu.net")).toBe(true);
    });
});

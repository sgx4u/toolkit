import { describe, expect, it } from "vitest";
import { normalizeEmailSubject } from "./normalize-email-subject.js";

describe("normalizeEmailSubject", () => {
    it.each([
        ["Re: Invoice 42", "Invoice 42"],
        ["Re: AW: Fwd: Invoice 42", "Invoice 42"],
        ["RE:Invoice 42", "Invoice 42"],
        ["Re[2]: Invoice", "Invoice"],
        ["RE(3): Invoice", "Invoice"],
        ["Re [2] : Invoice", "Invoice"],
        ["WG: Angebot", "Angebot"],
        ["SV: VS: Offert", "Offert"],
        ["TR : Devis", "Devis"],
        ["RE\u00a0: Devis", "Devis"],
        ["RV: RES: ENC: Pedido", "Pedido"],
        ["Antw: Doorst: Vraag", "Vraag"],
        ["回复：转发：发票", "发票"],
        ["答复: 回覆: 轉寄: 發票", "發票"],
        ["FW: Fw: fwd: Plan", "Plan"],
    ])("removes the marks of %j", (subject, expected) => {
        expect(normalizeEmailSubject(subject)).toBe(expected);
    });

    it.each([
        "Re-order 7",
        "Regarding: the lease",
        "Re the lease",
        "R: the language",
        "I: statement",
        "Question re: the lease",
        "[Fwd: Plan]",
        "[JIRA-12] Login fails",
        "Invoice 42",
        "Ärger im Büro",
    ])("keeps %j", (subject) => {
        expect(normalizeEmailSubject(subject)).toBe(subject);
    });

    it("keeps bracketed tags and removes the marks around them", () => {
        expect(normalizeEmailSubject("Re: [JIRA-12] Login")).toBe(
            "[JIRA-12] Login",
        );
        expect(normalizeEmailSubject("[EXTERNAL] RE: [web] AW: Login")).toBe(
            "[EXTERNAL] [web] Login",
        );
        expect(normalizeEmailSubject("Re: [web]")).toBe("[web]");
        expect(normalizeEmailSubject("[web]Re: Login")).toBe("[web] Login");
        expect(normalizeEmailSubject("[web]Re:")).toBe("[web]");
    });

    it("gives an empty text for a subject of only marks", () => {
        expect(normalizeEmailSubject("Re: Fwd:")).toBe("");
        expect(normalizeEmailSubject("")).toBe("");
    });

    it("writes the subject on one line", () => {
        expect(normalizeEmailSubject(" Re: Long\r\n  subject\u0000 ")).toBe(
            "Long subject",
        );
    });
});

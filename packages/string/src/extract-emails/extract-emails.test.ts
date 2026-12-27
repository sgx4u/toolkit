import { describe, expect, it } from "vitest";
import { extractEmails } from "./extract-emails.js";

describe("extractEmails", () => {
    it("returns addresses in order", () => {
        expect(extractEmails("a@b.co and c@d.co")).toEqual([
            "a@b.co",
            "c@d.co",
        ]);
        expect(extractEmails("mail a@b.com.")).toEqual(["a@b.com"]);
        expect(extractEmails("none")).toEqual([]);
        expect(extractEmails("")).toEqual([]);
    });

    it("leaves surrounding punctuation out", () => {
        expect(extractEmails("a@b.com.. ok")).toEqual(["a@b.com"]);
        expect(extractEmails("<a@b.com> (c@d.org)")).toEqual([
            "a@b.com",
            "c@d.org",
        ]);
        expect(extractEmails("a@b.co,c@d.org;e@f.net")).toEqual([
            "a@b.co",
            "c@d.org",
            "e@f.net",
        ]);
        expect(extractEmails("[a@b.co] {c@d.org}")).toEqual([
            "a@b.co",
            "c@d.org",
        ]);
        expect(extractEmails("joe\u0301x@b.co")).toEqual(["joe\u0301x@b.co"]);
        expect(extractEmails("write to jose\u0301@example.com please")).toEqual(
            ["jose\u0301@example.com"],
        );
        expect(extractEmails("u\u0308ser@example.com")).toEqual([
            "u\u0308ser@example.com",
        ]);
        expect(extractEmails("@a.com")).toEqual([]);
        expect(extractEmails(".a@b.co")).toEqual(["a@b.co"]);
        expect(extractEmails("'a@b.co")).toEqual(["a@b.co"]);
        expect(extractEmails("a@b!.co")).toEqual([]);
        expect(extractEmails("👨‍👩‍👧")).toEqual([]);
        expect(extractEmails("\uD800@b.co")).toEqual([]);
        expect(extractEmails("ada@example.com")).toEqual(["ada@example.com"]);
        expect(extractEmails("a@b")).toEqual([]);
        expect(extractEmails("a@b.xn--p1ai")).toEqual(["a@b.xn--p1ai"]);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(extractEmails(`${"a@".repeat(50_000)}`)).toEqual([]);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("keeps a candidate only when it is a practical address", () => {
        expect(extractEmails("ada@example.com")).toEqual(["ada@example.com"]);
        expect(extractEmails("ada.lovelace+tag@mail.example.co.uk")).toEqual([
            "ada.lovelace+tag@mail.example.co.uk",
        ]);
        expect(extractEmails("üser@example.com")).toEqual(["üser@example.com"]);
        expect(extractEmails("user1@example.com")).toEqual([
            "user1@example.com",
        ]);
        expect(extractEmails("٣@example.com")).toEqual(["٣@example.com"]);
        expect(extractEmails("a!#$%&'*+-/=?^_`{|}~b@example.com")).toEqual([
            "a!#$%&'*+-/=?^_`{|}~b@example.com",
        ]);
        expect(extractEmails("ada@xn--mnchen-3ya.de")).toEqual([
            "ada@xn--mnchen-3ya.de",
        ]);
        expect(extractEmails("ada@example.xn--p1ai")).toEqual([
            "ada@example.xn--p1ai",
        ]);
        expect(extractEmails("ada@example.XN--P1AI")).toEqual([
            "ada@example.XN--P1AI",
        ]);
        expect(extractEmails("ada@a-b.example.COM")).toEqual([
            "ada@a-b.example.COM",
        ]);
        expect(extractEmails("")).not.toContain("");
        expect(
            extractEmails(`${"a".repeat(64)}@${"b".repeat(186)}.com`),
        ).not.toContain(`${"a".repeat(64)}@${"b".repeat(186)}.com`);
        expect(extractEmails("ada @example.com")).not.toContain(
            "ada @example.com",
        );
        expect(extractEmails("Ada <ada@example.com>")).not.toContain(
            "Ada <ada@example.com>",
        );
        expect(extractEmails("example.com")).not.toContain("example.com");
        expect(extractEmails("@example.com")).not.toContain("@example.com");
        expect(extractEmails("a@b@example.com")).not.toContain(
            "a@b@example.com",
        );
        expect(extractEmails(`${"a".repeat(65)}@example.com`)).not.toContain(
            `${"a".repeat(65)}@example.com`,
        );
        expect(extractEmails(".ada@example.com")).not.toContain(
            ".ada@example.com",
        );
        expect(extractEmails("ada.@example.com")).not.toContain(
            "ada.@example.com",
        );
        expect(extractEmails("a..da@example.com")).not.toContain(
            "a..da@example.com",
        );
        expect(extractEmails('"ada"@example.com')).not.toContain(
            '"ada"@example.com',
        );
        expect(extractEmails("a(da@example.com")).not.toContain(
            "a(da@example.com",
        );
        expect(extractEmails("😀@example.com")).not.toContain("😀@example.com");
        expect(extractEmails("ada@")).not.toContain("ada@");
        expect(extractEmails("ada@localhost")).not.toContain("ada@localhost");
        expect(extractEmails("ada@[127.0.0.1]")).not.toContain(
            "ada@[127.0.0.1]",
        );
        expect(extractEmails("ada@münchen.de")).not.toContain("ada@münchen.de");
        expect(extractEmails("ada@.example.com")).not.toContain(
            "ada@.example.com",
        );
        expect(extractEmails("ada@example..com")).not.toContain(
            "ada@example..com",
        );
        expect(extractEmails("ada@example.com.")).not.toContain(
            "ada@example.com.",
        );
        expect(extractEmails("ada@-example.com")).not.toContain(
            "ada@-example.com",
        );
        expect(extractEmails("ada@example-.com")).not.toContain(
            "ada@example-.com",
        );
        expect(extractEmails("ada@exa_mple.com")).not.toContain(
            "ada@exa_mple.com",
        );
        expect(extractEmails(`ada@${"a".repeat(64)}.com`)).not.toContain(
            `ada@${"a".repeat(64)}.com`,
        );
        expect(extractEmails(`ada@${"a".repeat(63)}.com`)).toEqual([
            `ada@${"a".repeat(63)}.com`,
        ]);
        expect(extractEmails("ada@example.c")).not.toContain("ada@example.c");
        expect(extractEmails("ada@example.c0m")).not.toContain(
            "ada@example.c0m",
        );
        expect(extractEmails("ada@example.123456")).not.toContain(
            "ada@example.123456",
        );
        expect(extractEmails("ada@example.xn--a")).not.toContain(
            "ada@example.xn--a",
        );
        expect(extractEmails("ada@example.xn--ab-")).not.toContain(
            "ada@example.xn--ab-",
        );
        expect(extractEmails(`ada@example.${"a".repeat(64)}`)).not.toContain(
            `ada@example.${"a".repeat(64)}`,
        );
    });

    it("does not start a run of the local part with a combining mark", () => {
        expect(extractEmails("\u0301a@b.co")).toEqual([]);
        expect(extractEmails("a.\u0301b@b.co")).toEqual([]);
    });

    it("counts the length limits in graphemes", () => {
        const decomposed = "e\u0301";
        const longLocal = `${decomposed.repeat(33)}@example.com`;
        expect(extractEmails(longLocal)).toEqual([longLocal]);
        expect(extractEmails(`${"é".repeat(33)}@example.com`)).toHaveLength(1);
        expect(
            extractEmails(`${decomposed.repeat(64)}@example.com`),
        ).toHaveLength(1);
        expect(extractEmails(`${decomposed.repeat(65)}@example.com`)).toEqual(
            [],
        );

        const label = "a".repeat(63);
        const domain = `${label}.${label}.${label}.a.com`;
        const longAddress = `${decomposed.repeat(32)}@${domain}`;
        expect(extractEmails(longAddress)).toEqual([longAddress]);
        expect(extractEmails(`${"a".repeat(57)}@${domain}`)).toEqual([]);
        expect(extractEmails(`${"a".repeat(56)}@${domain}`)).toHaveLength(1);
    });
});

describe("extractEmails with other scripts after an address", () => {
    it.each([
        "请发邮件到 ada@a.com索取2.0版本",
        "ada@a.com에서.확인",
        "ada@a.comまで.以上",
        "ส่งที่ ada@a.comเพื่อดู.ครับ",
        "راسل ada@a.comللمزيد.شكرا",
    ])("ends the address in %j at its domain", (text) => {
        expect(extractEmails(text)).toEqual(["ada@a.com"]);
    });

    it("reads nothing inside a URL", () => {
        expect(extractEmails("see www.a.com/?to=bob@x.com")).toEqual([]);
    });
});

describe("extractEmails after a word written without spaces", () => {
    it.each([
        ["邮箱ada@example.com", ["ada@example.com"]],
        ["邮箱123456@example.com", ["123456@example.com"]],
        ["メールada@example.com", ["ada@example.com"]],
        ["連絡先はada.b+tag@example.com", ["ada.b+tag@example.com"]],
        ["이메일ada@example.com", ["ada@example.com"]],
        ["𠮷ada@example.com", ["ada@example.com"]],
        ["a@b.com和c@d.com", ["a@b.com", "c@d.com"]],
        [`${"请".repeat(70)}ada@example.com`, ["ada@example.com"]],
    ])("starts the address in %j after the word", (text, expected) => {
        expect(extractEmails(text)).toEqual(expected);
    });

    it.each([
        "张三@example.com",
        "ada张三@example.com",
        "张三.ada@example.com",
        "почтаada@example.com",
    ])("keeps the whole of %s", (address) => {
        expect(extractEmails(address)).toEqual([address]);
    });
});

describe("extractEmails before dots and dashes", () => {
    it.each(["ada@x.com...and reply", "ada@x.com--thanks", "ada@x.com..."])(
        "finds the address in %s",
        (text) => {
            expect(extractEmails(text)).toEqual(["ada@x.com"]);
        },
    );

    it("keeps a punycode ending and a hyphenated name", () => {
        expect(extractEmails("a@b.xn--p1ai")).toEqual(["a@b.xn--p1ai"]);
        expect(extractEmails("a@x.my--host.com")).toEqual(["a@x.my--host.com"]);
    });
});

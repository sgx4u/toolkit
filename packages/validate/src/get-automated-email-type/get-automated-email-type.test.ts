import { describe, expect, it } from "vitest";
import { getAutomatedEmailType } from "./get-automated-email-type.js";

describe("getAutomatedEmailType", () => {
    it.each([
        [{ "Auto-Submitted": "auto-replied (vacation)" }, "reply"],
        [{ "X-Autoreply": "yes", Precedence: "bulk" }, "reply"],
        [{ "X-Autorespond": "Away" }, "reply"],
        [{ Precedence: "auto_reply" }, "reply"],
        [{ "Auto-Submitted": "auto-replied", "Return-Path": "<>" }, "reply"],
        [
            {
                "Auto-Submitted": "auto-generated",
                "Return-Path": "<>",
                "X-Auto-Response-Suppress": "All",
            },
            "generated",
        ],
        [{ "Return-Path": " <> " }, "bounce"],
        [
            {
                "Auto-Submitted": "auto-replied",
                "X-Failed-Recipients": "sam@example.com",
            },
            "bounce",
        ],
        [
            {
                "Auto-Submitted": "auto-replied",
                "Content-Type":
                    'multipart/report; report-type="delivery-status"; boundary=x',
            },
            "bounce",
        ],
        [{ "List-Id": "News <news.example.com>" }, "bulk"],
        [{ "list-unsubscribe": "<https://example.com/off>" }, "bulk"],
        [{ PRECEDENCE: "Bulk" }, "bulk"],
        [{ Precedence: "list" }, "bulk"],
        [{ Precedence: "junk" }, "bulk"],
        [{ "Auto-Submitted": "auto-generated", "List-Id": "<a.b>" }, "bulk"],
        [{ "Auto-Submitted": "auto-generated; owner=x" }, "generated"],
        [{ "Auto-Submitted": "auto-notified" }, "generated"],
    ])("reads %j as %s", (headers, type) => {
        expect(getAutomatedEmailType(headers)).toBe(type);
    });

    it.each([
        [{}],
        [{ Subject: "Out of office", "Return-Path": "<sam@example.com>" }],
        [{ "Auto-Submitted": "no", "X-Autoreply": "no" }],
        [{ "Auto-Submitted": "", Precedence: "first-class" }],
        [{ "X-Auto-Response-Suppress": "All" }],
        [{ "Content-Type": "multipart/report; report-type=disposition" }],
        [{ "List-Id": undefined }],
    ])("reads %j as a mail of a person", (headers) => {
        expect(getAutomatedEmailType(headers)).toBeUndefined();
    });

    it("takes pairs, a Map, Headers and lists of values", () => {
        const pair = ["Auto-Submitted", "auto-replied"] as const;
        expect(getAutomatedEmailType([["To", "a@b.c"], pair])).toBe("reply");
        expect(getAutomatedEmailType(new Map([pair]))).toBe("reply");
        expect(getAutomatedEmailType(new Headers([[...pair]]))).toBe("reply");
        expect(
            getAutomatedEmailType({ "auto-submitted": ["auto-replied", "no"] }),
        ).toBe("reply");
    });
});

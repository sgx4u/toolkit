import { describe, expect, it } from "vitest";
import { redactUrl } from "./redact-url.js";

// An empty piece inside each fake token, so that secret scanners do not read
// a test value in this file as a real key.
const cut = "";

describe("redactUrl", () => {
    it.each([
        [
            "postgres://admin:hunter2@db.example.com/app",
            "postgres://admin:[REDACTED]@db.example.com/app",
        ],
        ["redis://:s3cret@cache:6379/0", "redis://:[REDACTED]@cache:6379/0"],
        [
            "mongodb+srv://u:p%40ss@a.example.net,b.example.net/db",
            "mongodb+srv://u:[REDACTED]@a.example.net,b.example.net/db",
        ],
        ["//u:p@host/x", "//u:[REDACTED]@host/x"],
        ["amqp://u:pa@ss@host", "amqp://u:[REDACTED]@host"],
        ["postgres://u:pa/ss@host/db", "postgres://u:[REDACTED]@host/db"],
        ["postgres://u:pa#ss@host/db", "postgres://u:[REDACTED]@host/db"],
        [
            "ftp://jane@example.com:pw@host",
            "ftp://jane@example.com:[REDACTED]@host",
        ],
        ["jdbc:postgresql://u:pw@host", "jdbc:postgresql://u:[REDACTED]@host"],
    ])("hides the password of %s", (url, expected) => {
        expect(redactUrl(url)).toBe(expected);
    });

    it.each([
        ["/cb?code=abc&state=1", "/cb?code=[REDACTED]&state=1"],
        ["?access_token=a.b&x", "?access_token=[REDACTED]&x"],
        [
            "https://a.example/#access_token=abc&token_type=Bearer",
            "https://a.example/#access_token=[REDACTED]&token_type=Bearer",
        ],
        ["/#/reset?token=abc", "/#/reset?token=[REDACTED]"],
        ["/a?API-Key=abc#top", "/a?API-Key=[REDACTED]#top"],
        ["/a?user%5Bpassword%5D=x", "/a?user%5Bpassword%5D=[REDACTED]"],
        ["/a?token=ab?cd&page=2", "/a?token=[REDACTED]&page=2"],
        ["/a?next=/cb?token=abc", "/a?next=/cb?token=[REDACTED]"],
        ["/a?next=%2Fcb%3Ftoken%3Dabc", "/a?next=[REDACTED]"],
        [
            "https://b.s3.example/k?X-Amz-Credential=AKID&X-Amz-Signature=deadbeef&X-Amz-Date=1",
            "https://b.s3.example/k?X-Amz-Credential=[REDACTED]&X-Amz-Signature=[REDACTED]&X-Amz-Date=1",
        ],
    ])("hides the parameters of %s", (url, expected) => {
        expect(redactUrl(url)).toBe(expected);
    });

    it("hides a secret of a known shape anywhere", () => {
        const token = `gh${cut}p_abcdefghijklmnopqrstuvwxyz1234567890`;
        expect(redactUrl(`https://${token}@github.com/a/b`)).toBe(
            "https://[REDACTED]@github.com/a/b",
        );
        const bot = `123456789:A${cut}A${"b".repeat(33)}`;
        expect(redactUrl(`https://api.telegram.org/bot${bot}/getMe`)).toBe(
            "https://api.telegram.org/bot[REDACTED]/getMe",
        );
    });

    it.each([
        "",
        "https://example.com:8080/a?page=2&sort=name#top",
        "http://localhost:3000/@user",
        "http://[::1]:80/a@b",
        "ssh://git@github.com:22/a/b.git",
        "https://jane@example.com/a",
        "mailto:jane@example.com",
        "https://example.com/?token=&q=%zz",
        "not a url",
    ])("leaves %s as it is", (url) => {
        expect(redactUrl(url)).toBe(url);
    });

    it("reads the options", () => {
        expect(
            redactUrl({
                url: "/a?PIN=1&token=2",
                parameters: ["p-in"] as const,
                replacement: "***",
            }),
        ).toBe("/a?PIN=***&token=***");
    });

    it("finishes a long input quickly", () => {
        for (const url of [
            `/a?${"a=%41&".repeat(20_000)}`,
            `/a?token=${"?".repeat(100_000)}`,
            `//a:${"/".repeat(100_000)}`,
        ]) {
            const started = performance.now();
            redactUrl(url);
            expect(performance.now() - started).toBeLessThan(2000);
        }
    });

    it("does not read a port followed by an address as a password", () => {
        const url = "http://localhost:3000,user=jane@example.com";
        expect(redactUrl(url)).toBe(url);
    });
});

describe("redactUrl, plural names", () => {
    it("hides them", () => {
        expect(redactUrl("/a?credentials=include&cookies=true")).toBe(
            "/a?credentials=[REDACTED]&cookies=[REDACTED]",
        );
    });
});

describe("redactUrl, passwords that redactSecrets leaves in a text", () => {
    it.each([
        ["a space", "pass word"],
        ["a quote", "it's"],
        ["the shape of a variable", "$PASSWORD"],
        ["over 256 characters", "x".repeat(300)],
        ["over 256 characters before a slash", `${"x".repeat(300)}/y`],
    ])("hides one with %s", (_, password) => {
        expect(redactUrl(`http://user:${password}@host/db`)).toBe(
            "http://user:[REDACTED]@host/db",
        );
    });

    it("hides a parameter that holds an encoded address with one", () => {
        const next = encodeURIComponent("https://user:hunter2@host/db");
        expect(redactUrl(`/a?next=${next}&page=2`)).toBe(
            "/a?next=[REDACTED]&page=2",
        );
    });
});

describe("redactUrl path parameters", () => {
    it.each([
        [
            "sqlserver://h;user=sa;password=abc;",
            "sqlserver://h;user=sa;password=[REDACTED];",
        ],
        [
            "jdbc:sqlserver://localhost:1433;databaseName=a;Password=p/q",
            "jdbc:sqlserver://localhost:1433;databaseName=a;Password=[REDACTED]",
        ],
        [
            "https://a.example/cart;jsessionid=A1B2/items?page=2",
            "https://a.example/cart;jsessionid=[REDACTED]/items?page=2",
        ],
        ["/a;v=1;token=x#top", "/a;v=1;token=[REDACTED]#top"],
        ["/a?next=%2Fb%3Btoken%3Dx", "/a?next=[REDACTED]"],
        ["/a;v=1;page=2", "/a;v=1;page=2"],
    ])("reads %s", (url, expected) => {
        expect(redactUrl(url)).toBe(expected);
    });

    it("hides a numbered password of a form", () => {
        expect(redactUrl("/change?new_password1=a&new_password2=a")).toBe(
            "/change?new_password1=[REDACTED]&new_password2=[REDACTED]",
        );
    });
});

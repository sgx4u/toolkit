import { describe, expect, it } from "vitest";
import { createRedactionStream } from "../create-redaction-stream/create-redaction-stream.js";
import { findNamedSecrets } from "./named-secret.util.js";
import { redactObject } from "../redact-object/redact-object.js";
import { redactSecrets } from "../redact-secrets/redact-secrets.js";
import { redactText } from "../redact-text/redact-text.js";

/** Replaces only the values after secret names, and the known shapes. */
function hide(text: string): string {
    return redactSecrets({
        text,
        isFindingNamedSecrets: true,
        replacement: "*",
    });
}

/** Writes text through a redacting stream in chunks of one size. */
async function stream(text: string, size: number): Promise<string> {
    const source = new ReadableStream<string>({
        start: (controller) => {
            for (let index = 0; index < text.length; index += size) {
                controller.enqueue(text.slice(index, index + size));
            }
            controller.close();
        },
    });
    let output = "";
    await source
        .pipeThrough(createRedactionStream({ kinds: ["namedSecret"] }).stream)
        .pipeTo(
            new WritableStream<string>({
                write: (chunk) => {
                    output += chunk;
                },
            }),
        );

    return output;
}

describe("named secrets", () => {
    it.each([
        [
            "const password: string = 'hunter2';",
            "const password: string = '*';",
        ],
        ['def f(password: str = "x1"):', 'def f(password: str = "*"):'],
        ['let token: &str = "x1";', 'let token: &str = "*";'],
        ['val secret: String? = "x1"', 'val secret: String? = "*"'],
        ["pwd: string | null = 'x1'", "pwd: string | null = '*'"],
        ["password: str = None", "password: str = None"],
        ["password: stringent", "password: *"],
    ])("reads past the type in %s", (text, expected) => {
        expect(hide(text)).toBe(expected);
    });

    it("reads past the type in a stream", async () => {
        const text = "const password: string = 'hunter2';";
        expect(await stream(text, 1)).toBe(
            "const password: string = '[NAMED_SECRET_1]';",
        );
    });

    it("reads a quoted value of millions of characters", () => {
        const value = "a".repeat(9 << 20);
        for (const quote of [`"`, "'", `\\"`]) {
            expect(() =>
                hide(`password=${quote}${value}${quote}`),
            ).not.toThrow();
        }
    });

    it("reads a quoted value of millions of escapes", () => {
        for (const escape of ["\\n", "''a"]) {
            const quote = escape === "''a" ? "'" : `"`;
            const text = `password=${quote}${escape.repeat(5_000_000)}`;
            expect(() => hide(text)).not.toThrow();
        }
    });

    it.each([
        ["DB_PASSWORD=hunter2", "DB_PASSWORD=*"],
        ["export API_TOKEN='a b c'", "export API_TOKEN='*'"],
        ["failed password=hunter2 user=bob", "failed password=* user=bob"],
        ["password: hunter2\nuser: bob", "password: *\nuser: bob"],
        ['password: "a \\"b\\" c" # x', 'password: "*" # x'],
        ["X-API-Key: abc123def", "X-API-Key: *"],
        ["Cookie: session=abc123; a=b\nHost: x", "Cookie: *\nHost: x"],
        ["Set-Cookie: sid=1; Path=/", "Set-Cookie: *"],
        ['curl -H "Cookie: a=1; b=2" /x', 'curl -H "Cookie: *" /x'],
        [
            'curl -H "X-API-Key: abc123" https://x.y',
            'curl -H "X-API-Key: *" https://x.y',
        ],
        ["Authorization: Bearer abc123", "Authorization: Bearer *"],
        ["Authorization: Token abc, x", "Authorization: Token *, x"],
        ["authorization: Digest a=1, b=2", "authorization: *"],
        ['{"Authorization": "Bearer abc"}', '{"Authorization": "Bearer *"}'],
        ["mysql --password hunter2 -h db", "mysql --password * -h db"],
        ["x --token='a b' --api-key=k1", "x --token='*' --api-key=*"],
        ['log {"password":"hunter2"} end', 'log {"password":"*"} end'],
        ['{"pin": 1234}', '{"pin": *}'],
        ['{\\"password\\":\\"hunter2\\"}', '{\\"password\\":\\"*\\"}'],
        ["a\\npin=1234", "a\\npin=*"],
        [
            "Server=db;User Id=sa;Password=hunter2;",
            "Server=db;User Id=sa;Password=*;",
        ],
        ["/cb?token=abc&page=2", "/cb?token=*&page=2"],
        ['config["password"] = "x"', 'config["password"] = "*"'],
        ["'secret' => 'abc'", "'secret' => '*'"],
        ["login(password=abc)", "login(password=*)"],
        ["password=a(b)", "password=*"],
        ['msg="password: hunter2"', 'msg="password: *"'],
        [
            '"credentials": {"password": "x"}',
            '"credentials": {"password": "*"}',
        ],
        ["पासवर्ड password=पासवर्ड१२३", "पासवर्ड password=*"],
        ['password="unclosed text\nnext', 'password="*\nnext'],
    ])("hides the value in %j", (text, expected) => {
        expect(hide(text)).toBe(expected);
    });

    it.each([
        "password=",
        'password: ""',
        "password:\n  nested: 1",
        "password: null",
        "PASSWORD=None",
        "use_token: true",
        "password=${DB_PASSWORD}",
        "password: ${{ secrets.DB }}",
        "password=$DB_PASSWORD",
        "set password=%DB_PASSWORD%",
        "password: process.env.DB_PASSWORD,",
        "password: [REDACTED]",
        "password=[NAMED_SECRET_1]",
        "password: ****",
        "Authorization: Bearer [REDACTED]",
        "password: |",
        "password: <your password>",
        "password=<redacted>",
        "password == other",
        "Token::new()",
        "the password is hunter2",
        "tokenCount: 5",
        "docker login --password-stdin file",
        "user: bob",
        "secrets: []",
    ])("leaves %j", (text) => {
        expect(hide(text)).toBe(text);
    });

    it("is off unless asked for", () => {
        const text = "password: hunter2";
        expect(redactSecrets(text)).toBe(text);
        expect(redactText(text).text).toBe(text);
        expect(redactObject({ value: text }).value).toBe(text);
    });

    it("gives one finding for a value of a known shape", () => {
        const text = "token=ghp_abcdefghijklmnopqrstuvwxyz1234567890";
        const { findings } = redactText({
            text,
            kinds: ["namedSecret", "secret"],
        });
        expect(findings.map((finding) => finding.kind)).toEqual(["secret"]);
        const kinds: string[] = [];
        redactSecrets({
            text,
            isFindingNamedSecrets: true,
            replacement: (kind) => {
                kinds.push(kind);

                return "*";
            },
        });
        expect(kinds).toEqual(["github"]);
    });

    it("takes more names", () => {
        expect(
            redactSecrets({
                text: "licence-key: X42",
                isFindingNamedSecrets: true,
                secretNames: ["licence_key"],
            }),
        ).toBe("licence-key: [REDACTED]");
        expect(
            redactText({
                text: "licence=X42",
                kinds: ["namedSecret"],
                secretNames: ["licence"],
            }).text,
        ).toBe("licence=[NAMED_SECRET_1]");
        expect(
            redactObject({
                value: "licence=X42",
                kinds: ["namedSecret"],
                keys: ["licence"],
            }).value,
        ).toBe("licence=[NAMED_SECRET_1]");
    });

    it("hides at most 65,536 characters of a value", () => {
        const result = hide(`password=${"a".repeat(70_000)}`);
        expect(result).toBe(`password=*${"a".repeat(70_000 - 65_536)}`);
    });

    it.each([
        [
            String.raw`say \"password=abc\" now`,
            String.raw`say \"password=*\" now`,
        ],
        [
            String.raw`{"cmd":"curl -H \"Cookie: a=b; c=d\" https://a.b"}`,
            String.raw`{"cmd":"curl -H \"Cookie: *\" https://a.b"}`,
        ],
    ])("keeps the escaped quote after the value in %s", (text, expected) => {
        expect(hide(text)).toBe(expected);
    });

    it("keeps the bracket after a scheme and the longest value", () => {
        const value = "a".repeat(65_536);
        expect(hide(`authorization: "Bearer ${value})}"`)).toBe(
            'authorization: "Bearer *)}"',
        );
    });

    it.each([1, 7, 100])(
        "finds values split across chunks of %i",
        async (size) => {
            const filler = "plain words ".repeat(40);
            const long = "abc def ".repeat(60);
            const text = `${filler}password: hunter2 ${filler}key token="${long}" ${filler}Cookie: ${long}end\n${filler}`;
            expect(await stream(text, size)).toBe(
                redactText({ text, kinds: ["namedSecret"] }).text,
            );
        },
    );
});

describe("findNamedSecrets, stand-ins, schemes and types", () => {
    it.each([
        '{"apiKey": "<YOUR_API_KEY>"}',
        'password="<password>"',
        "Authorization: Bearer <token>",
    ])("keeps the stand-in in %s", (text) => {
        expect(findNamedSecrets(text)).toEqual([]);
    });

    it.each([
        ["X-Auth-Token: Token 9944b09199c62b", "9944b09199c62b"],
        ["X-Api-Key: ApiKey 9f8e7d6c5b4a", "9f8e7d6c5b4a"],
        ["api_key=Token 9f8e7d6c5b4a; a=1", "9f8e7d6c5b4a"],
        ['password: SecretStr = "hunter2"', "hunter2"],
        ['password="token ring pass"', "token ring pass"],
    ])("hides the value of %s", (text, value) => {
        expect(
            findNamedSecrets(text).map(({ start, end }) =>
                text.slice(start, end),
            ),
        ).toEqual([value]);
    });
});

describe("findNamedSecrets, many quoted headers on one line", () => {
    it("reads them in linear time", () => {
        const text = '"cookie: a" '.repeat(70_000);
        const started = performance.now();

        expect(findNamedSecrets(text)).toHaveLength(70_000);
        expect(performance.now() - started).toBeLessThan(3000);
    });
});

describe("findNamedSecrets, secret names inside and beside other ones", () => {
    const outers = ["credentials", "secrets", "token", "cookies", "password"];
    const inners = ["password", "apiKey", "session", "pass", "client_secret"];
    const quotes = [`"`, "'", "`"];
    const spellings: ((outer: string, inner: string, q: string) => string)[] = [
        // YAML, also in flow style
        (outer, inner, q) => `${outer}: {${inner}: ${q}hunt er2${q}}`,
        (outer, inner, q) => `${outer}:\n  ${inner}: ${q}hunt er2${q}`,
        // JSON and JavaScript objects
        (outer, inner, q) => `{"${outer}": {"${inner}": ${q}hunt er2${q}}}`,
        (outer, inner, q) => `const ${outer} = {${inner}: ${q}hunt er2${q}}`,
        (outer, inner, q) => `${outer}={${inner}:${q}hunt er2${q}}`,
        (outer, inner, q) => `${outer} = {${inner} = ${q}hunt er2${q}}`,
        (outer, inner, q) => `${outer}: [${inner} => ${q}hunt er2${q}]`,
        (outer, inner, q) => `${outer}: Config(${inner}=${q}hunt er2${q})`,
        // Log lines
        (outer, inner, q) => `Invalid ${outer}: ${inner}: ${q}hunt er2${q}`,
        (outer, inner, q) => `${outer}: ${inner}=${q}hunt er2${q} id=7`,
        (outer, inner, q) => `${outer}: --${inner} ${q}hunt er2${q}`,
        // Environment and query
        (outer, inner, q) => `${outer}= ${inner}= ${q}hunt er2${q}`,
        (outer, inner, q) => `?${outer}=&${inner}=${q}hunt er2${q}`,
        // Beside
        (outer, inner, q) => `${outer}: x1, ${inner}: ${q}hunt er2${q}`,
    ];

    it.each(spellings.map((spell, index) => [index, spell] as const))(
        "hides the inner value of spelling %i",
        (_index, spell) => {
            for (const outer of outers) {
                for (const inner of inners) {
                    for (const quote of quotes) {
                        const text = spell(outer, inner, quote);
                        const hidden = hide(text);

                        expect(hidden, text).not.toMatch(/hunt|er2/);
                        // A `cookies:` header is hidden to the end of its line.
                        if (!hidden.includes("cookies: *")) {
                            expect(hidden, text).toContain(inner);
                        }
                    }
                }
            }
        },
    );

    it.each([
        ["credentials: {password: hunter2}", "credentials: {password: *}"],
        ["token: (password: hunter2)", "token: (password: *)"],
        ["Invalid token: password: hunter2", "Invalid token: password: *"],
        ["DB_PASSWORD=password=hunter2", "DB_PASSWORD=*"],
        ["?auth=token=abc&a=1", "?auth=*&a=1"],
        ["password: dGVzdA== x", "password: * x"],
        ["password: pass:word", "password: *"],
    ])("reads %s", (text, expected) => {
        expect(hide(text)).toBe(expected);
    });

    it("reads them in a stream", async () => {
        const text = 'credentials: {password: "hunter2"} '.repeat(20);
        expect(await stream(text, 1)).toBe(
            redactText({ text, kinds: ["namedSecret"] }).text,
        );
    });

    it.each(["password:", "{password:", "password={"])(
        "reads a long run of %j in linear time",
        (piece) => {
            const started = performance.now();
            findNamedSecrets(piece.repeat(100_000));

            expect(performance.now() - started).toBeLessThan(3000);
        },
    );
});

describe("findNamedSecrets, backticks and doubled quotes", () => {
    it.each([
        ["password=`abc def`", "password=`*`"],
        ["const token = `abc def`;", "const token = `*`;"],
        ["SET `password` = 'a b'", "SET `password` = '*'"],
        ["run `login password=abc` now", "run `login password=*` now"],
        ["`Cookie: a=1; b=2` sent", "`Cookie: *` sent"],
        ["x --token `a b`", "x --token `*`"],
        ["token: `${value}`", "token: `${value}`"],
        ["password: 'it''s secret'", "password: '*'"],
        ["SET password = 'a''b;c', x = 1", "SET password = '*', x = 1"],
        ["f(password='', user='bob')", "f(password='', user='bob')"],
        [
            "['password', 'a'], password: 'b'",
            "['password', 'a'], password: '*'",
        ],
    ])("reads %s", (text, expected) => {
        expect(hide(text)).toBe(expected);
    });

    it.each([1, 7])("reads them in chunks of %i", async (size) => {
        const text = `${"word ".repeat(80)}password: 'it''s secret' ${"word ".repeat(80)}`;
        expect(await stream(text, size)).toBe(
            redactText({ text, kinds: ["namedSecret"] }).text,
        );
    });
});

describe("findNamedSecrets, lists", () => {
    it.each([
        ['data: {"passwords":["hunter2"]}', 'data: {"passwords":["*"]}'],
        ['password: ["hunter2"]', 'password: ["*"]'],
        [
            '{"passwords": [\n  "a b",\n  "c2"\n], "n": "x"}',
            '{"passwords": [\n  "*",\n  "*"\n], "n": "x"}',
        ],
        ["passwords: [hunter2, hunter3]", "passwords: [*, *]"],
        ['{"pin": [1234, 5678]}', '{"pin": [*, *]}'],
        [
            '{\\"passwords\\":[\\"a1\\",\\"b 2\\"]}',
            '{\\"passwords\\":[\\"*\\",\\"*\\"]}',
        ],
        ['secrets: [["a1"], ["b2"]] end', 'secrets: [["*"], ["*"]] end'],
        [
            'secrets: [{"password": "a1"}, "b2"]',
            'secrets: [{"password": "*"}, "b2"]',
        ],
        ['secrets: ["password" => "x1"]', 'secrets: ["password" => "*"]'],
        ['secrets: ["a1"]password=x1', 'secrets: ["*"]password=*'],
        ['secrets: [[user_password: "x1"', 'secrets: [[user_password: "*"'],
        ['{"cookie": ["a=1"]}', '{"cookie": ["*"]}'],
        ['password: ["a1", "b2"', 'password: ["*", "*"'],
        ['secrets: ["${A}", "", "b2"]', 'secrets: ["${A}", "", "*"]'],
        ["Cookie: [a, b]; c=1", "Cookie: *"],
        [
            'passwords: ["a1", {"note": "b", "pin": "c2"}]',
            'passwords: ["*", {"note": "b", "pin": "*"}]',
        ],
    ])("hides each item in %j", (text, expected) => {
        expect(hide(text)).toBe(expected);
    });

    it.each([
        'secret: {"value":"hunter2"}',
        'tokens = ["x" for x in y]',
        "password: [ -d /x ]",
        "secrets: []",
    ])("leaves %j", (text) => {
        expect(hide(text)).toBe(text);
    });

    it("reads at most 65,536 characters of a list", () => {
        const item = '"abcdefgh", ';
        const result = hide(`secrets: [${item.repeat(6000)}"last-one"]`);
        expect(result.startsWith('secrets: ["*", "*", ')).toBe(true);
        expect(result.endsWith('"last-one"]')).toBe(true);
    });

    it.each([1, 50, 1000])(
        "finds every item of a long list in chunks of %i",
        async (size) => {
            const items = Array.from(
                { length: 100 },
                (_, index) => `"secret-value-${index}"`,
            );
            const text = `${"word ".repeat(80)}"passwords": [${items.join(",\n  ")}] end`;
            const output = await stream(text, size);

            expect(output).not.toContain("secret-value");
            expect(output).toBe(
                redactText({ text, kinds: ["namedSecret"] }).text,
            );
        },
    );
});

describe("findNamedSecrets, written defaults of variables", () => {
    it.each([
        [
            "POSTGRES_PASSWORD: ${DB_PASSWORD:-changeme}",
            "POSTGRES_PASSWORD: ${DB_PASSWORD:-*}",
        ],
        ["password=${DB_PASSWORD-changeme}", "password=${DB_PASSWORD-*}"],
        ["password=${db_password:=changeme}", "password=${db_password:=*}"],
        ['password: "${DB_PASSWORD:a b}"', 'password: "${DB_PASSWORD:*}"'],
        ["password: ${db.password:changeme}", "password: ${db.password:*}"],
        ["password=${A:-${B:-changeme}}", "password=${A:-${B:-*}}"],
        ['passwords: ["${A:-x1}"]', 'passwords: ["${A:-*}"]'],
        ["{password=${A:-x1}}", "{password=${A:-*}}"],
        ["password=${A:-x1", "password=${A:-*"],
    ])("hides the default in %s", (text, expected) => {
        expect(hide(text)).toBe(expected);
    });

    it.each([
        "password=${DB_PASSWORD:-}",
        "password=${DB_PASSWORD:-$OTHER}",
        "password=${DB_PASSWORD:-${OTHER}}",
        "password: ${DB_PASSWORD:?required}",
        "password: ${env:DB_PASSWORD}",
    ])("leaves %s", (text) => {
        expect(hide(text)).toBe(text);
    });
});

describe("findNamedSecrets, string prefixes and triple quotes", () => {
    it.each([
        ['password = r"correct horse"', 'password = r"*"'],
        ["password = b'correct horse'", "password = b'*'"],
        ['password = Rb"correct horse"', 'password = Rb"*"'],
        ['var password = @"correct horse";', 'var password = @"*";'],
        ['password = $@"correct horse"', 'password = $@"*"'],
        ['password = """correct horse"""', 'password = """*"""'],
        ["password = r'''correct horse'''", "password = r'''*'''"],
        ["passwords: [b'a b', u'c d']", "passwords: [b'*', u'*']"],
        ['token: password=b"correct horse"', 'token: password=b"*"'],
        ['msg="password=b" id=1', 'msg="password=*" id=1'],
        ["password = b''", "password = b''"],
    ])("reads %s", (text, expected) => {
        expect(hide(text)).toBe(expected);
    });
});

describe("findNamedSecrets, a value that reads as a name", () => {
    it.each([
        [
            "DB_PASSWORD=secret: connection refused",
            "DB_PASSWORD=*: connection refused",
        ],
        ["auth: {user: 'a', pass: 'b'}", "auth: {user: 'a', pass: '*'}"],
        ["auth: {user:'a', pass:'b'}", "auth: {user:'a', pass:'*'}"],
        ["secret: {a: 1}", "secret: {a: 1}"],
    ])("reads %s", (text, expected) => {
        expect(hide(text)).toBe(expected);
    });
});

describe("findNamedSecrets, optional declarations", () => {
    it.each([
        ['password?: string = "abc"', 'password?: string = "*"'],
        ["apiKey?: str | None = 'abc'", "apiKey?: str | None = '*'"],
        ["password?: string;", "password?: string;"],
        ['Lost your password?: "see help"', 'Lost your password?: "see help"'],
    ])("reads %s", (text, expected) => {
        expect(hide(text)).toBe(expected);
    });
});

describe("findNamedSecrets, YAML block values", () => {
    it.each([
        ["client_secret: >-\n  abc", "client_secret: >-\n  *"],
        [
            "password: |\n    a b\n\n    c\nuser: bob",
            "password: |\n    *\nuser: bob",
        ],
        [
            "  - password: |2+ # old\r\n      a\r\n    user: x",
            "  - password: |2+ # old\r\n      *\r\n    user: x",
        ],
        ['"token": >\n abc\n', '"token": >\n *\n'],
        ["password: |\nuser: bob", "password: |\nuser: bob"],
        ["a:\n  password: |\n  user: bob", "a:\n  password: |\n  user: bob"],
        ["password: |\n  ${PASSWORD}", "password: |\n  ${PASSWORD}"],
        ["notes: |\n  abc", "notes: |\n  abc"],
    ])("reads %j", (text, expected) => {
        expect(hide(text)).toBe(expected);
    });

    it("reads many block openings in linear time", () => {
        const text = "password: |\n".repeat(50_000);
        const started = performance.now();

        expect(findNamedSecrets(text)).toEqual([]);
        expect(performance.now() - started).toBeLessThan(3000);
    });
});

describe("findNamedSecrets, a YAML tag or anchor", () => {
    it.each([
        ["password: !!str hunter2", "password: !!str [REDACTED]"],
        ["password: &pw hunter2", "password: &pw [REDACTED]"],
        ["password: !!str 'hunter2'", "password: !!str '[REDACTED]'"],
        [
            "password: !vault |\n  abc123\n",
            "password: !vault |\n  [REDACTED]\n",
        ],
        ["password: !important", "password: [REDACTED]"],
    ])("reads the value in %j", (text, expected) => {
        expect(redactSecrets({ text, isFindingNamedSecrets: true })).toBe(
            expected,
        );
    });

    it.each(["client_key", "client-key-data", "REDIS_AUTH", "SESSION_KEY"])(
        "reads %s as a secret name",
        (name) => {
            expect(
                redactSecrets({
                    text: `${name}: hunter2x`,
                    isFindingNamedSecrets: true,
                }),
            ).toBe(`${name}: [REDACTED]`);
        },
    );
});

describe("findNamedSecrets, YAML lists written with dashes", () => {
    it.each([
        ["secrets:\n  - hunter2\n  - s3cret\n", "secrets:\n  - *\n  - *\n"],
        ["password:\n- hunter2", "password:\n- *"],
        ['passwords:\n  - "a1 b2"\n', 'passwords:\n  - "*"\n'],
        [
            "password: # old ones\r\n\r\n  # first\r\n  - 'a b' # x\r\n  - c d # y\r\nuser: bob",
            "password: # old ones\r\n\r\n  # first\r\n  - '*' # x\r\n  - * # y\r\nuser: bob",
        ],
        [
            "app:\n  - secrets: &old\n    - - !!str a1\n    - [b2, c3]\n  - name: db",
            "app:\n  - secrets: &old\n    - - !!str *\n    - [*, *]\n  - name: db",
        ],
        [
            "secrets:\n- |\n  a b\n  c\n- d4\nnext: 1",
            "secrets:\n- |\n  *\n- *\nnext: 1",
        ],
        [
            "credentials:\n  - name: db\n    hosts:\n      - local\n    password: x1\n  - y2",
            "credentials:\n  - name: db\n    hosts:\n      - local\n    password: *\n  - *",
        ],
        ["secrets:\n  - password=x1", "secrets:\n  - *"],
        ["password:\n  # token: abc\n  - x1", "password:\n  # token: *\n  - *"],
    ])("hides each item in %j", (text, expected) => {
        expect(hide(text)).toBe(expected);
    });

    it.each([
        "user:\n  - bob",
        "secrets:\n  - ${DB_PASSWORD}\n  - true",
        "  secrets:\n- a",
        "secrets:\nnames:\n  - a",
        "secrets:\n---\n- a",
        "secrets:\n  -a",
        "password: # set it below\nuser: bob",
        "Enter your password:\n- at least 8 characters",
    ])("leaves %j", (text) => {
        expect(hide(text)).toBe(text);
    });

    it("reads at most 65,536 characters of a list", () => {
        const result = hide(`secrets:\n${"  - abcdefgh\n".repeat(7000)}`);
        expect(result.startsWith("secrets:\n  - *\n  - *\n")).toBe(true);
        expect(result.endsWith("  - abcdefgh\n")).toBe(true);
    });

    it("hides them in redactText and redactObject", () => {
        const text = "secrets:\n  - hunter2";
        const expected = "secrets:\n  - [NAMED_SECRET_1]";

        expect(redactText({ text, kinds: ["namedSecret"] }).text).toBe(
            expected,
        );
        expect(
            redactObject({ value: text, kinds: ["namedSecret"] }).value,
        ).toBe(expected);
    });

    it.each([1, 7, 100])(
        "finds every item of a long list in chunks of %i",
        async (size) => {
            const items = Array.from(
                { length: 100 },
                (_, index) => `  - secret-value-${index}\n`,
            );
            const text = `${"word ".repeat(80)}\npasswords:\n  # all\n${items.join("")}end: 1`;
            const output = await stream(text, size);

            expect(output).not.toContain("secret-value");
            expect(output).toBe(
                redactText({ text, kinds: ["namedSecret"] }).text,
            );
        },
    );

    it.each(["password:\n", "password:\n- a\n", "- password:\n- x: y\n"])(
        "reads many of %j in linear time",
        (piece) => {
            const started = performance.now();
            findNamedSecrets(piece.repeat(50_000));

            expect(performance.now() - started).toBeLessThan(3000);
        },
    );
});

describe("findNamedSecrets, lines under a YAML name", () => {
    it.each([
        "db:\n  password:\n  other",
        "note my password:\n                       hello",
        'secrets:\n  - {"a":"b"}\n  - {user:x}',
        'secrets:\n  - "a" b',
        "note secrets:\n     - a",
    ])("does not take %j for a value of the name", (text) => {
        expect(findNamedSecrets(text)).toEqual([]);
    });
});

describe("findNamedSecrets, the recovery words of a wallet", () => {
    const words = (count: number) =>
        Array.from({ length: count }, (_, i) =>
            i % 2 === 0 ? "sausage" : "éclair",
        ).join(" ");

    it.each([
        [`MNEMONIC=${words(12)}\nPORT=1`, "MNEMONIC=*\nPORT=1"],
        [`seed_phrase: ${words(24)}, x`, "seed_phrase: *, x"],
        [`walletMnemonic2 = ${words(25)}`, "walletMnemonic2 = *"],
        [`--mnemonic ${words(12)} --port 1`, "--mnemonic * --port 1"],
        [`mnemonic="${words(12)}"`, 'mnemonic="*"'],
        [`mnemonic=${words(12)} password=x1`, "mnemonic=* password=*"],
        [`seed_phrase: ${words(24)}  token: x1`, "seed_phrase: *  token: *"],
        [`invalid mnemonic: ${words(24)}: bad`, "invalid mnemonic: *: bad"],
        [`mnemonic: ${words(11)}`, `mnemonic: * ${words(11).slice(8)}`],
        [`password=${words(12)}`, `password=* ${words(12).slice(8)}`],
        ["the opcode mnemonic is MOV", "the opcode mnemonic is MOV"],
    ])("hides them in %j", (text, expected) => {
        expect(hide(text)).toBe(expected);
    });

    it.each([1, 7, 100])("hides them in chunks of %i", async (size) => {
        const text = `${"log line\n".repeat(60)}MNEMONIC=${words(24)}\n${"end ".repeat(200)}`;
        const output = await stream(text, size);

        expect(output).toContain("MNEMONIC=[NAMED_SECRET_1]\nend");
        expect(output).toBe(redactText({ text, kinds: ["namedSecret"] }).text);
    });

    it("reads long runs of letters and words in linear time", () => {
        const text = `mnemonic=${"a".repeat(500_000)} ${"mnemonic=a ".repeat(50_000)}`;

        expect(hide(text).length).toBeLessThan(text.length);
    });
});

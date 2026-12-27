// eslint-disable-next-line no-restricted-imports -- these tests need a real server
import { createServer, request as sendRequest } from "node:http";
// eslint-disable-next-line no-restricted-imports -- these tests need a real server
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { restoreText } from "../restore-text/restore-text.js";
import { redactObject } from "./redact-object.js";

/** The copy `redactObject` makes of `value`. */
function copyOf(value: unknown): unknown {
    return redactObject({ value }).value;
}

describe("redactObject", () => {
    it("hides secret keys and searches other strings", () => {
        const request = Object.freeze({
            method: "POST",
            url: "/login?access_token=abc&page=2",
            headers: Object.freeze({
                Authorization: "Bearer abc",
                "set-cookie": ["sid=1"],
                "X-API-Key": "k",
                host: "example.com",
            }),
            body: { password: 1234, client_secret: "s", mail: "a@b.co" },
            tokenCount: 7,
            errorCode: "code",
            hasPassword: true,
            apiKey: null,
        });
        const { value, vault, findings } = redactObject({ value: request });
        expect(value).toEqual({
            method: "POST",
            url: "/login?access_token=[SECRET_1]&page=2",
            headers: {
                Authorization: "[REDACTED]",
                "set-cookie": "[REDACTED]",
                "X-API-Key": "[REDACTED]",
                host: "example.com",
            },
            body: {
                password: "[REDACTED]",
                client_secret: "[REDACTED]",
                mail: "[EMAIL_1]",
            },
            tokenCount: 7,
            errorCode: "code",
            hasPassword: true,
            apiKey: null,
        });
        expect(vault).toEqual({ "[SECRET_1]": "abc", "[EMAIL_1]": "a@b.co" });
        expect(findings).toContainEqual({
            kind: "email",
            path: ["body", "mail"],
            replacement: "[EMAIL_1]",
            start: 0,
            end: 6,
        });
        expect(findings).toContainEqual({
            kind: "sensitiveKey",
            path: ["body", "password"],
            replacement: "[REDACTED]",
        });
        expect(restoreText({ text: "[EMAIL_1]", vault })).toBe("a@b.co");
    });

    it("hides header pairs, raw headers and named values", () => {
        expect(
            copyOf({
                pairs: [
                    ["Cookie", "a=1"],
                    ["Accept", "text/html"],
                ],
                rawHeaders: ["Authorization", "x", "Host", "example.com"],
                har: [
                    { name: "authorization", value: "x" },
                    { key: "page", value: "2" },
                ],
                fields: ["password", "email"],
            }),
        ).toEqual({
            pairs: [
                ["Cookie", "[REDACTED]"],
                ["Accept", "text/html"],
            ],
            rawHeaders: ["Authorization", "[REDACTED]", "Host", "example.com"],
            har: [
                { name: "authorization", value: "[REDACTED]" },
                { key: "page", value: "2" },
            ],
            fields: ["password", "email"],
        });
    });

    it("copies errors, maps, sets, dates and boxed values to plain data", () => {
        const error = Object.assign(new TypeError("mail a@b.co"), {
            config: { headers: { authorization: "x" } },
            cause: new Error("inner"),
        });
        const copied = copyOf(error) as Record<string, unknown>;
        expect(copied).toMatchObject({
            name: "TypeError",
            message: "mail [EMAIL_1]",
            config: { headers: { authorization: "[REDACTED]" } },
            cause: { name: "Error", message: "inner" },
        });
        expect(typeof copied.stack).toBe("string");
        expect(
            copyOf({
                map: new Map([["password", "x"]]),
                headers: new Headers({ cookie: "a", accept: "b" }),
                query: new URLSearchParams("a=1&a=2&token=3"),
                set: new Set(["a@b.co"]),
                date: new Date(0),
                badDate: new Date(Number.NaN),
                url: new URL("https://u:p@example.com/"),
                pattern: /a/g,
                boxed: [new String("x"), new Number(1), new Boolean(false)],
                big: 1n,
            }),
        ).toEqual({
            map: { password: "[REDACTED]" },
            headers: { cookie: "[REDACTED]", accept: "b" },
            query: { a: ["1", "2"], token: "[REDACTED]" },
            set: ["[EMAIL_1]"],
            date: "1970-01-01T00:00:00.000Z",
            badDate: "Invalid Date",
            url: "https://u:[SECRET_1]@example.com/",
            pattern: "/a/g",
            boxed: ["x", 1, false],
            big: 1n,
        });
    });

    it("hides the secret parameters of a URL in a URLSearchParams too", () => {
        const text =
            "code=a1&code=a2&key=b1&sig=c1&sid=d1&page=2&zip_code=75001";
        const value = { query: new URLSearchParams(text) };
        const hidden = "[REDACTED]";

        const result = redactObject({ value });
        expect(result.value).toEqual({
            query: {
                code: hidden,
                key: hidden,
                sig: hidden,
                sid: hidden,
                page: "2",
                zip_code: "75001",
            },
        });
        expect(result.findings[0]).toEqual({
            kind: "sensitiveKey",
            path: ["query", "code"],
            replacement: hidden,
        });
        expect(String(value.query)).toBe(text);

        // As in a URL, only with the secret kind on; a secret key always is.
        expect(
            redactObject({
                value: new URLSearchParams("code=a1&token=b1&ref=c1"),
                kinds: ["email"],
                keys: ["ref"],
            }).value,
        ).toEqual({ code: "a1", token: hidden, ref: hidden });

        // The same names stay in every other object.
        const plain = { code: "a1", key: "b1", sig: "c1", sid: "d1" };
        expect(
            redactObject({ value: [plain, new Map(Object.entries(plain))] })
                .value,
        ).toEqual([plain, plain]);
    });

    it("copies a map with a key that is not text as pairs", () => {
        const loop = new Map<unknown, unknown>([[1, "x"]]);
        loop.set({ self: loop }, loop);
        const { value, findings } = redactObject({
            value: {
                objects: new Map([
                    [{ id: 1 }, "x"],
                    [{ id: 2 }, "y"],
                ]),
                numbers: new Map<unknown, unknown>([
                    [1, "a"],
                    ["1", "b"],
                ]),
                mixed: new Map<unknown, unknown>([
                    ["password", "hunter2"],
                    [{ token: "t", mail: "a@b.co" }, { pin: 1234 }],
                    [Symbol("s"), "c@d.co"],
                ]),
                loop,
                empty: new Map(),
            },
        });
        expect(value).toEqual({
            objects: [
                [{ id: 1 }, "x"],
                [{ id: 2 }, "y"],
            ],
            numbers: [
                [1, "a"],
                ["1", "b"],
            ],
            mixed: [
                ["password", "[REDACTED]"],
                [
                    { token: "[REDACTED]", mail: "[EMAIL_1]" },
                    { pin: "[REDACTED]" },
                ],
                ["[Symbol]", "[EMAIL_2]"],
            ],
            loop: [
                [1, "x"],
                [{ self: "[Circular]" }, "[Circular]"],
            ],
            empty: {},
        });
        expect(findings).toContainEqual({
            kind: "sensitiveKey",
            path: ["mixed", 0, 1],
            replacement: "[REDACTED]",
        });
    });

    it("uses toJSON and own properties of other objects", () => {
        class User {
            password = "x";
            name = "Jane";
        }
        const document = { internal: 1, toJSON: () => new User() };
        expect(
            copyOf([
                new User(),
                document,
                { toJSON: () => "a@b.co" },
                { toJSON: () => ["a@b.co", { password: "x" }] },
                { toJSON: () => null },
                null,
            ]),
        ).toEqual([
            { password: "[REDACTED]", name: "Jane" },
            { password: "[REDACTED]", name: "Jane" },
            "[EMAIL_1]",
            ["[EMAIL_1]", { password: "[REDACTED]" }],
            null,
            null,
        ]);
    });

    it("says what it cannot read", () => {
        const cycle: Record<string, unknown> = {};
        cycle.self = cycle;
        const shared = { a: 1 };
        const revoked = Proxy.revocable({}, {});
        revoked.revoke();
        expect(
            copyOf({
                cycle,
                twice: [shared, shared],
                call: () => 1,
                symbol: Symbol("x"),
                bytes: new Uint8Array(2),
                buffer: new ArrayBuffer(2),
                promise: Promise.resolve(1),
                revoked: revoked.proxy,
                getter: {
                    get broken(): string {
                        throw new Error("no");
                    },
                },
                thrower: {
                    toJSON: () => {
                        throw new Error("no");
                    },
                },
            }),
        ).toEqual({
            cycle: { self: "[Circular]" },
            twice: [{ a: 1 }, { a: 1 }],
            call: "[Function]",
            symbol: "[Symbol]",
            bytes: "[Binary]",
            buffer: "[Binary]",
            promise: "[Unreadable]",
            revoked: "[Unreadable]",
            getter: { broken: "[Unreadable]" },
            thrower: "[Unreadable]",
        });

        let deep: unknown = "end";
        for (let level = 0; level < 100_000; level += 1) deep = [deep];
        expect(JSON.stringify(copyOf(deep))).toContain("[Too deep]");
    });

    it("repeats a depth cut wherever a shared object is held", () => {
        const shared = { a: { b: 1 } };
        let deep: unknown = shared;
        for (let level = 0; level < 98; level += 1) deep = { deep };
        const copy = copyOf({ deep, shared }) as { shared: unknown };
        expect(copy.shared).toEqual({ a: "[Too deep]" });
    });

    it("hides keys that hold private values and keeps them apart", () => {
        const { value } = redactObject({
            value: { "a@b.co": 1, "c@d.co": 2, __proto__x: 3 },
            replacement: "*",
        });
        expect(value).toEqual({ "*": 1, "* 2": 2, __proto__x: 3 });
        const parsed: unknown = JSON.parse('{"__proto__":{"token":"x"}}');
        expect(JSON.stringify(copyOf(parsed))).toBe(
            '{"__proto__":{"token":"[REDACTED]"}}',
        );
    });

    it("takes the options", () => {
        const value = {
            pin: "4821",
            otp: 5,
            text: "a@b.co ID-7 /a?token=x",
        };
        const result = redactObject({
            value,
            keys: ["P_IN"],
            kinds: ["email"],
            detectors: [{ kind: "id", find: () => [{ start: 7, end: 11 }] }],
            replacement: (kind, secret) => `<${kind}:${secret.length}>`,
        });
        expect(result.value).toEqual({
            pin: "<sensitiveKey:4>",
            otp: "[REDACTED]",
            text: "<email:6> <id:4> /a?token=x",
        });
        expect(result.vault).toEqual({});
        expect(
            redactObject({
                value: { licence: "X42", pin: 5 },
                keys: ["licence"] as const,
                replacement: "***",
            }).value,
        ).toEqual({ licence: "***", pin: "***" });
        expect(
            redactObject({ value: "a@b.co", vault: { "[EMAIL_1]": "x@y.co" } })
                .value,
        ).toBe("[EMAIL_2]");
    });

    it("finishes large inputs quickly", () => {
        const list = Array.from({ length: 20_000 }, (_, index) => ({
            id: index,
            note: "plain",
        }));
        for (const value of [
            list,
            "/a?b=1".repeat(20_000),
            "//@".repeat(30_000),
        ]) {
            const started = performance.now();
            redactObject({ value });
            expect(performance.now() - started).toBeLessThan(3000);
        }
    });

    it("redacts each key once when keys are hidden by one text", () => {
        let calls = 0;
        const { value, findings } = redactObject({
            value: { "a@x.com": 1, "b@x.com": 2, "c@x.com": 3 },
            replacement: () => {
                calls += 1;

                return "***";
            },
        });
        expect(value).toEqual({ "***": 1, "*** 2": 2, "*** 3": 3 });
        expect(findings).toHaveLength(3);
        expect(calls).toBe(3);
    });

    it("finishes many keys hidden by one text quickly", () => {
        const many = Object.fromEntries(
            Array.from({ length: 5000 }, (_, i) => [`u${i}@x.com`, i]),
        );
        const started = Date.now();
        const { findings } = redactObject({ value: many, replacement: "***" });
        expect(findings).toHaveLength(5000);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("marks files and shared memory as binary", () => {
        const value = [
            new Blob(["a"]),
            new File(["abc"], "a.txt"),
            new SharedArrayBuffer(2),
        ];
        expect(redactObject({ value }).value).toEqual([
            "[Binary]",
            "[Binary]",
            "[Binary]",
        ]);
    });

    it.each([
        [
            '{"password":"hunter2","mail":"a@b.co"}',
            '{"password":"[REDACTED]","mail":"[EMAIL_1]"}',
        ],
        ["user=bob&password=hunter2", "user=bob&password=[SECRET_1]"],
        ["mail a@b.co", "mail [EMAIL_1]"],
    ])("hides the message %s in the stack too", (message, expected) => {
        const error = new Error(message);
        error.stack = `Error: ${message}\n    at c@d.co`;
        const { value, findings } = redactObject({ value: error });

        expect(value).toEqual({
            name: "Error",
            message: expected,
            stack: `Error: ${expected}\n    at [EMAIL_${message.includes("@") ? 2 : 1}]`,
        });
        expect(findings.at(-1)).toMatchObject({
            path: ["stack"],
            start: error.stack.indexOf("c@d.co"),
            end: error.stack.length,
        });
    });

    it("reads a message that other text touches with that text", () => {
        const value = { message: "jane", stack: "Error: jane@b.co" };

        expect(redactObject({ value }).value).toEqual({
            message: "jane",
            stack: "Error: [EMAIL_1]",
        });
    });

    it("reads a stack without its message as any other string", () => {
        const stack = "at a@b.co";

        expect(redactObject({ value: { message: "", stack } }).value).toEqual({
            message: "",
            stack: "at [EMAIL_1]",
        });
        expect(
            redactObject({ value: { message: "gone", stack } }).value,
        ).toEqual({ message: "gone", stack: "at [EMAIL_1]" });
        expect(
            redactObject({ value: { message: 1, stack: [stack] } }).value,
        ).toEqual({ message: 1, stack: ["at [EMAIL_1]"] });
    });

    it("copies an error from its own toJSON, with its name and stack", () => {
        class RequestError extends Error {
            request = { internal: true };

            toJSON(): unknown {
                return { message: this.message, password: "hunter2" };
            }
        }
        const error = new RequestError("failed for a@b.co");
        const { value } = redactObject({ value: error });
        expect(Object.keys(value as object)).toEqual([
            "name",
            "message",
            "password",
            "stack",
        ]);
        expect(value).toMatchObject({
            name: "Error",
            message: "failed for [EMAIL_1]",
            password: "[REDACTED]",
        });

        const short = Object.assign(new Error("long"), {
            toJSON: () => "short",
        });
        expect(redactObject({ value: short }).value).toMatchObject({
            name: "Error",
            message: "short",
        });
        const own = Object.assign(new Error("own"), {
            toJSON: () => ({ stack: "at a@b.co" }),
        });
        expect(redactObject({ value: own }).value).toEqual({
            name: "Error",
            stack: "at [EMAIL_1]",
        });
    });

    it("copies an object held in many places once", () => {
        const students = Array.from({ length: 6 }, () => ({
            courses: [] as object[],
        }));
        const courses = Array.from({ length: 6 }, () => ({
            students: [] as object[],
            mail: "a@b.co",
        }));
        for (const student of students) {
            for (const course of courses) {
                student.courses.push(course);
                course.students.push(student);
            }
        }
        const { value, findings } = redactObject({ value: students });
        expect(findings).toHaveLength(6);
        expect(JSON.stringify(value).length).toBeLessThan(100_000);

        const shared = { mail: "a@b.co" };
        const copy = copyOf([shared, shared]) as object[];
        expect(copy[0]).toEqual({ mail: "[EMAIL_1]" });
        expect(copy[1]).toBe(copy[0]);
    });

    it("hides a header pair also when it was first copied elsewhere", () => {
        const pair = ["authorization", "abc"];
        const raw = ["cookie", "sid=1"];
        expect(
            copyOf({ first: pair, raw, headers: [pair], rawHeaders: raw }),
        ).toEqual({
            first: ["authorization", "abc"],
            raw: ["cookie", "sid=[SECRET_1]"],
            headers: [["authorization", "[REDACTED]"]],
            rawHeaders: ["cookie", "[REDACTED]"],
        });
    });

    it.each([
        ["GET /cb?code=abc, ok", "GET /cb?code=[SECRET_1], ok"],
        ["(url=/cb?token=abc) done", "(url=/cb?token=[SECRET_1]) done"],
        ["see /cb?token=abc.", "see /cb?token=[SECRET_1]."],
        ["/cb?token=abc; /cb?code=.", "/cb?token=[SECRET_1]; /cb?code=."],
        ["/cb?token=a.b", "/cb?token=[SECRET_1]"],
    ])("leaves the mark that ends a clause in %s", (text, expected) => {
        expect(copyOf(text)).toBe(expected);
    });

    it("copies a request and a response without their bodies", () => {
        const request = new Request("https://example.com/a?token=abc", {
            method: "POST",
            headers: { authorization: "Bearer abc", accept: "text/html" },
            body: "secret",
        });
        expect(copyOf(request)).toEqual({
            method: "POST",
            url: "https://example.com/a?token=[SECRET_1]",
            headers: {
                accept: "text/html",
                authorization: "[REDACTED]",
                "content-type": "text/plain;charset=UTF-8",
            },
        });
        const response = new Response("secret", {
            status: 401,
            headers: { "set-cookie": "sid=1" },
        });
        expect(copyOf(response)).toMatchObject({
            url: "",
            status: 401,
            headers: { "set-cookie": "[REDACTED]" },
        });
    });
});

describe("redactObject, loops and plural names", () => {
    it("writes each object of a loop once", () => {
        const nodes = Array.from(
            { length: 30 },
            (): Record<string, unknown> => ({}),
        );
        for (const node of nodes) {
            nodes.forEach((other, index) => {
                node[`n${index}`] = other;
            });
        }
        const { value } = redactObject({ value: nodes });
        expect(JSON.stringify(value).length).toBeLessThan(20_000);
    });

    it("marks a later reference to an object of a loop", () => {
        const first: Record<string, unknown> = {};
        const second = { back: first };
        const third = { on: second };
        first.second = second;
        first.third = third;
        const own: Record<string, unknown> = {};
        own.own = own;
        const shared = { a: 1 };

        expect(
            redactObject({
                value: [first, second, third, third, own, own, shared, shared],
            }).value,
        ).toEqual([
            { second: { back: "[Circular]" }, third: { on: "[Circular]" } },
            "[Circular]",
            "[Circular]",
            "[Circular]",
            { own: "[Circular]" },
            "[Circular]",
            { a: 1 },
            { a: 1 },
        ]);
    });

    it("marks an object whose loop runs through a finished object", () => {
        const first: Record<string, unknown> = {};
        const second = { plain: {}, third: { first } };
        const last = { second };
        first.second = second;
        first.last = last;

        expect(redactObject({ value: [first, second, last] }).value).toEqual([
            {
                second: { plain: {}, third: { first: "[Circular]" } },
                last: { second: "[Circular]" },
            },
            "[Circular]",
            "[Circular]",
        ]);
    });

    it("reads the parameters of a URL when `kinds` holds secrets", () => {
        const value = "/a?code=x a@b.co";

        expect(redactObject({ value, kinds: ["secret"] }).value).toBe(
            "/a?code=[SECRET_1] a@b.co",
        );
        expect(redactObject({ value, kinds: ["email"] }).value).toBe(
            "/a?code=x [EMAIL_1]",
        );
    });

    it("hides plural key names, but not tokens", () => {
        expect(
            redactObject({
                value: {
                    apiKeys: ["a"],
                    api_keys: "b",
                    privateKeys: ["c"],
                    tokens: 3,
                },
            }).value,
        ).toEqual({
            apiKeys: "[REDACTED]",
            api_keys: "[REDACTED]",
            privateKeys: "[REDACTED]",
            tokens: 3,
        });
    });
    it("hides secret parameters of a form body", () => {
        const { value } = redactObject({
            value: ["password=hunter2&user=a", "a=1&token=x#y&b=2", "a=1&b=2"],
        });

        expect(value).toEqual([
            "password=[SECRET_1]&user=a",
            "a=1&token=[SECRET_2]&b=2",
            "a=1&b=2",
        ]);
    });

    it.each(["\n", "\r\n", "&", "&\n"])(
        "reads a form body that ends in %j",
        (end) => {
            const value = `user=a&password=hunter2${end}`;

            expect(redactObject({ value }).value).toBe(
                `user=a&password=[SECRET_1]${end}`,
            );
        },
    );

    it("reads only a whole string as a form body", () => {
        const text = "set password=hunter2&user=a";

        expect(redactObject({ value: text }).value).toBe(text);
    });

    it("keeps the times of a log with phone countries", () => {
        const value = { createdAt: "2024-01-15 10:30:00" };

        expect(redactObject({ value, phoneCountries: ["IN"] }).value).toEqual(
            value,
        );
    });

    it("reads a string that is wholly JSON", () => {
        const body = JSON.stringify({
            password: "hunter2",
            user: { pin: 1234, mail: "jane@example.com" },
            items: [{ client_secret: "zz" }],
        });
        const result = redactObject({ value: { body } });
        expect(result.value).toEqual({
            body: '{"password":"[REDACTED]","user":{"pin":"[REDACTED]","mail":"[EMAIL_1]"},"items":[{"client_secret":"[REDACTED]"}]}',
        });
        expect(result.findings[0]).toMatchObject({
            kind: "sensitiveKey",
            path: ["body", "password"],
        });
    });

    it("keeps the text of JSON with nothing to hide, and every digit", () => {
        const body = '{ "id": 12345678901234567890, "a": [1, 2.50] }';
        expect(redactObject({ value: body }).value).toBe(body);
        expect(
            redactObject({ value: '{"id":12345678901234567890,"otp":"1"}' })
                .value,
        ).toBe('{"id":"12345678901234567890","otp":"[REDACTED]"}');
    });

    it("reads JSON that starts with a byte order mark", () => {
        const body = '\uFEFF{"password":"x1"}';
        expect(redactObject({ value: { body } }).value).toEqual({
            body: '{"password":"[REDACTED]"}',
        });
        const plain = '\uFEFF{"id":7}';
        expect(redactObject({ value: plain }).value).toBe(plain);
    });

    it("searches JSON that was cut off as text", () => {
        const body = '{"mail":"jane@example.com","na';
        expect(redactObject({ value: body }).value).toBe(
            '{"mail":"[EMAIL_1]","na',
        );
    });

    it.each([
        '{"token":"[REDACTED]","score":0.30000000000000004}',
        '{"pin":"[REDACTED]","lat":22.5726459999999998}',
    ])("reads a JSON string with a long decimal, as in %s", (expected) => {
        const text = expected.replace("[REDACTED]", "abc");
        const { value } = redactObject({ value: text });
        expect(JSON.parse(value as string)).toEqual(JSON.parse(expected));
    });
});

describe("redactObject, inside JSON strings", () => {
    it("points a finding into the parsed JSON", () => {
        const body = '{"user":{"email":"jane@example.com"}}';
        expect(redactObject({ value: { body } }).findings).toEqual([
            {
                kind: "email",
                path: ["body", "user", "email"],
                replacement: "[EMAIL_1]",
                start: 0,
                end: 16,
            },
        ]);
    });

    it("cuts JSON nested past the limit, though nothing else is found", () => {
        const d = `${"[".repeat(101)}{"password":"hunter2"}${"]".repeat(101)}`;
        const copied = JSON.stringify(redactObject({ value: { d } }).value);
        expect(copied).toContain("[Too deep]");
        expect(copied).not.toContain("hunter2");
    });

    it("reads a JSON string of millions of characters", () => {
        const body = `{"note":"${"a ".repeat(5 << 20)}"}`;
        expect(redactObject({ value: { body }, kinds: [] }).value).toEqual({
            body,
        });
    });
});

describe("redactObject, a JSON string searched once", () => {
    it.each([
        ['{"amex":378282246310005}', {}],
        ['{"aadhaar":234123412346}', {}],
        ['{"mobile":919876543210}', { phoneCountries: ["IN"] }],
    ])("keeps the numbers of %s", (body, options) => {
        expect(redactObject({ value: body, ...options }).value).toBe(body);
        const mixed = `{"password":"x",${body.slice(1)}`;
        expect(redactObject({ value: mixed, ...options }).value).toBe(
            `{"password":"[REDACTED]",${body.slice(1)}`,
        );
    });

    it("does not replace a replacement again", () => {
        const result = redactObject({
            value: '{"token":"abc","mail":"jane@example.com"}',
            kinds: ["namedSecret", "email"],
            replacement: () => "user@redacted.invalid",
        });
        expect(result.findings.map(({ kind }) => kind)).toEqual([
            "sensitiveKey",
            "email",
        ]);
    });

    it("drops the text of a repeated name, which is not searched", () => {
        const { value } = redactObject({
            value: '{"a":"jane@example.com","a":1}',
        });
        expect(value).toBe('{"a":1}');
    });
});

describe("redactObject, capitalised pairs", () => {
    it("hides the Value beside a secret Name or Key", () => {
        const { value } = redactObject({
            value: [
                { Name: "DB_PASSWORD", Value: "hunter2" },
                { Key: "apiKey", Value: "abc123" },
                { Name: "region", Value: "eu-west-1" },
            ],
        });

        expect(value).toEqual([
            { Name: "DB_PASSWORD", Value: "[REDACTED]" },
            { Key: "apiKey", Value: "[REDACTED]" },
            { Name: "region", Value: "eu-west-1" },
        ]);
    });
});

describe("redactObject, more key names inside strings", () => {
    it.each([
        ["licence=X42&a=1", "licence=[SECRET_1]&a=1"],
        ["/cb?licence=X42", "/cb?licence=[SECRET_1]"],
        ["see /cb?a=1&licence=X42.", "see /cb?a=1&licence=[SECRET_1]."],
        ["licence=X42", "licence=[SECRET_1]"],
    ])("hides them in %s", (text, expected) => {
        expect(redactObject({ value: text, keys: ["licence"] }).value).toBe(
            expected,
        );
    });

    it.each([
        ["password=hunter2", "password=[SECRET_1]"],
        ["code=abc123&\n", "code=[SECRET_1]&\n"],
        ["page=2", "page=2"],
        ["password=", "password="],
        ["password=hunter2 failed", "password=hunter2 failed"],
    ])("reads one pair only under a secret name: %j", (text, expected) => {
        expect(redactObject({ value: text }).value).toBe(expected);
    });
});

describe("redactObject on outside input", () => {
    it("reads the headers of a Node request", () => {
        class Message {
            rawHeaders = ["Authorization", "x"];
            get headers(): object {
                return Object.assign(Object.create(null) as object, {
                    authorization: "x",
                });
            }
        }
        expect(redactObject({ value: new Message() }).value).toEqual({
            rawHeaders: ["Authorization", "[REDACTED]"],
            headers: { authorization: "[REDACTED]" },
        });
    });

    it("hides the headers in the messages of a Node server and client", async () => {
        const copies: unknown[] = [];
        const server = createServer((request, response) => {
            response.statusCode = 201;
            response.setHeader("Set-Cookie", ["a=S3CRET", "b=S3CRET"]);
            response.write("S3CRET body");
            copies.push(copyOf(request), copyOf(response));
            response.end();
        });
        await new Promise<void>((resolve) => {
            server.listen(0, "127.0.0.1", resolve);
        });
        const { port } = server.address() as AddressInfo;
        await new Promise<void>((resolve, reject) => {
            const request = sendRequest(
                {
                    port,
                    host: "127.0.0.1",
                    path: "/items",
                    headers: { "X-Api-Key": "S3CRET", accept: "text/plain" },
                },
                (response) => {
                    copies.push(copyOf(request), copyOf(response));
                    response.resume().on("end", resolve);
                },
            );
            request.on("error", reject).end();
        });
        server.close();

        expect(JSON.stringify(copies)).not.toContain("S3CRET");
        expect(copies[1]).toMatchObject({
            statusCode: 201,
            headers: { "set-cookie": "[REDACTED]" },
        });
        expect(copies[2]).toMatchObject({
            method: "GET",
            path: "/items",
            headers: { "x-api-key": "[REDACTED]", accept: "text/plain" },
        });
    });

    it("hides the headers of a Node request that could not connect", async () => {
        const headers = { cookie: "a=S3CRET" };
        const request = sendRequest({ host: "127.0.0.1", port: 1, headers });
        const error = await new Promise<Error>((resolve) => {
            request.on("error", resolve).end();
        });
        const copy = copyOf(Object.assign(error, { request }));

        expect(JSON.stringify(copy)).not.toContain("S3CRET");
        expect(copy).toMatchObject({
            request: { headers: { cookie: "[REDACTED]" } },
        });
    });

    it("searches a path parameter of a URL in a string", () => {
        const value = "see https://a.example/b;password=x now";
        expect(redactObject({ value }).value).toBe(
            "see https://a.example/b;password=[SECRET_1] now",
        );
    });

    it("does not throw on millions of escapes or form pairs", () => {
        const json = `{"a":"${"\\n".repeat(4_000_000)}"}`;
        expect(() => redactObject({ value: json })).not.toThrow();
        const form = `password=x${"&a=1".repeat(3_000_000)}`;
        expect(() => redactObject({ value: form })).not.toThrow();
    }, 60_000);

    it("hides a password in JSON with millions of escapes", () => {
        const doc = "line\n".repeat(4_000_000);
        const body = JSON.stringify({ password: "hunter2", doc });
        const { value } = redactObject({ value: { body }, kinds: [] });
        // Compared as a boolean, since a failure would print the whole text.
        expect(
            (value as { body: string }).body ===
                JSON.stringify({ password: "[REDACTED]", doc }),
        ).toBe(true);
    }, 60_000);
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { createErrorClass } from "../create-error-class/create-error-class.js";
import { serializeError } from "./serialize-error.js";

describe("serializeError", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("writes the name, message, code and cause, without the stack", () => {
        const cause = Object.assign(new Error("reset"), { code: "ECONNRESET" });
        expect(serializeError(new TypeError("Bad", { cause }))).toStrictEqual({
            name: "TypeError",
            message: "Bad",
            cause: { name: "Error", message: "reset", code: "ECONNRESET" },
        });
    });

    it("keeps the stack when asked", () => {
        const error = new Error("x", { cause: new Error("y") });
        const data = serializeError(error, { includeStack: true });
        expect(data.stack).toBe(error.stack);
        expect(data.cause).toHaveProperty("stack");
    });

    it("reads the stack only when asked, because an engine builds it then", () => {
        let reads = 0;
        const error = Object.defineProperty(new Error("x"), "stack", {
            get: () => {
                reads += 1;
                return "s";
            },
        });
        serializeError(error);
        expect(reads).toBe(0);
        expect(serializeError(error, { includeStack: true }).stack).toBe("s");
    });

    it("writes aggregated errors and the details of your own class", () => {
        const NotFound = createErrorClass<{ id: string }>({
            name: "NotFound",
            code: "NF",
        });
        const error = new AggregateError(
            [new NotFound("gone", { details: { id: "7" } }), "text"],
            "All failed",
        );
        expect(serializeError(error)).toStrictEqual({
            name: "AggregateError",
            message: "All failed",
            errors: [
                {
                    name: "NotFound",
                    message: "gone",
                    code: "NF",
                    details: { id: "7" },
                },
                "text",
            ],
        });
    });

    it("leaves out secret-looking keys at every level", () => {
        const error = Object.assign(new Error("x"), {
            password: "1",
            apiKey: "2",
            "x-api-key": "3",
            headers: { Authorization: "4", "set-cookie": "5", accept: "json" },
            body: { access_token: "6", clientSecret: "7", maxTokens: 8 },
        });
        expect(serializeError(error)).toStrictEqual({
            name: "Error",
            message: "x",
            headers: { accept: "json" },
            body: { maxTokens: 8 },
        });
    });

    it("writes JSON-safe values", () => {
        const data = serializeError(
            Object.assign(new Error("x"), {
                big: 10n,
                nan: Number.NaN,
                when: new Date(0),
                set: new Set([1]),
                list: [undefined, () => 1],
                skipped: undefined,
                run: () => 1,
                proto: JSON.parse('{"__proto__": 1}') as unknown,
                broken: {
                    get value(): never {
                        throw new Error("no");
                    },
                },
                toJson: {
                    toJSON: () => {
                        throw new Error("no");
                    },
                },
            }),
        );
        expect(JSON.parse(JSON.stringify(data))).toStrictEqual(data);
        expect(JSON.stringify(data)).toBe(
            '{"name":"Error","message":"x","big":"10","nan":null,"when":"1970-01-01T00:00:00.000Z","set":[1],"list":[null,null],"proto":{"__proto__":1},"broken":{},"toJson":"[Unreadable]"}',
        );
    });

    it("marks a cycle, not a value used twice", () => {
        const shared = { id: 1 };
        const error = Object.assign(new Error("x"), {
            first: shared,
            second: shared,
        });
        Object.assign(error, { self: error });
        error.cause = error;
        expect(serializeError(error)).toMatchObject({
            cause: "[Circular]",
            self: "[Circular]",
            first: shared,
            second: shared,
        });
    });

    it("stops at the depth limit", () => {
        const error = new Error("a", {
            cause: new Error("b", { cause: new Error("c") }),
        });
        expect(serializeError(error, { maximumDepth: 0 }).cause).toBe(
            "[Truncated]",
        );
        expect(serializeError(error, { maximumDepth: 1 }).cause).toStrictEqual({
            name: "Error",
            message: "b",
            cause: "[Truncated]",
        });
    });

    it("ignores the `toJSON` of an error", () => {
        const error = Object.assign(new Error("a"), { toJSON: () => "b" });
        expect(serializeError(error)).toStrictEqual({
            name: "Error",
            message: "a",
        });
    });

    it("counts what `toJSON` returns as the level of its object", () => {
        const doc = { toJSON: () => ({ id: 1 }) };
        const error = Object.assign(new Error("a"), { doc });
        expect(serializeError(error, { maximumDepth: 1 }).doc).toStrictEqual({
            id: 1,
        });
    });

    it("calls `toJSON` once, also when its result has one", () => {
        const user = {
            id: 1,
            pin: 2,
            born: new Date(0),
            toJSON(): object {
                const { pin: _pin, ...rest } = this;
                return rest;
            },
        };
        const endless = (): object => ({ toJSON: endless });
        const error = Object.assign(new Error("a"), { user, doc: endless() });
        const { user: written, doc } = serializeError(error);
        expect(written).toStrictEqual({
            id: 1,
            born: "1970-01-01T00:00:00.000Z",
        });
        expect(written).toStrictEqual(JSON.parse(JSON.stringify(user)));
        expect(doc).toStrictEqual({});
    });

    it("stops after 100,000 values", () => {
        const data = serializeError(
            Object.assign(new Error("x"), {
                list: Array.from({ length: 200_000 }, () => 1),
            }),
        );
        const list = data.list as unknown[];
        // The list itself is one of the 100,000 values, and the mark is none.
        expect(list).toHaveLength(100_000);
        expect(list.at(-1)).toBe("[Truncated]");
    });

    it("ends a list of objects with one mark, and none when all fit", () => {
        const writeList = (length: number): unknown[] => {
            const list = Array.from({ length }, () => ({}));
            const error = Object.assign(new Error("x"), { list });
            return serializeError(error).list as unknown[];
        };
        // The list itself is one of the 100,000 values.
        expect(writeList(99_999).at(-1)).toStrictEqual({});
        expect(writeList(100_001).slice(-2)).toStrictEqual([{}, "[Truncated]"]);
    });

    it("writes a typed array as a list, and reads no more than it keeps", () => {
        const error = Object.assign(new Error("x"), {
            body: new Uint8Array([1, 2]),
            buffer: Buffer.from("a"),
        });
        expect(serializeError(error)).toStrictEqual({
            name: "Error",
            message: "x",
            body: [1, 2],
            buffer: [97],
        });
        const started = performance.now();
        const huge = Object.assign(new Error("x"), {
            body: new Uint8Array(20_000_000),
        });
        expect(serializeError(huge).body).toHaveLength(100_000);
        expect(performance.now() - started).toBeLessThan(500);
    });

    it("writes both errors of a `SuppressedError`", () => {
        // What `using` throws, built by hand because Node 22 has no such class.
        const error = Object.defineProperties(new Error("suppressed"), {
            error: { value: new Error("close failed") },
            suppressed: { value: new Error("query failed") },
        });
        expect(serializeError(error)).toStrictEqual({
            name: "Error",
            message: "suppressed",
            error: { name: "Error", message: "close failed" },
            suppressed: { name: "Error", message: "query failed" },
        });
    });

    it("does not change the error", () => {
        const details = { password: "1", list: [1n], stack: "s" };
        const error = Object.assign(new Error("x"), { details });
        const { stack } = error;
        serializeError(error);
        expect(error.details).toBe(details);
        expect(details).toStrictEqual({
            password: "1",
            list: [1n],
            stack: "s",
        });
        expect(error.stack).toBe(stack);
    });

    it("keeps the stack made for a value that is no error, when asked", () => {
        const data = serializeError("boom", { includeStack: true });
        expect(data.stack).toMatch(/^Error: boom\n/);
    });

    it("takes any thrown value", () => {
        expect(serializeError("boom")).toStrictEqual({
            name: "Error",
            message: "boom",
        });
        expect(serializeError({ error: "no", token: "t" })).toStrictEqual({
            name: "Error",
            message: "no",
            cause: { error: "no" },
        });
    });

    it.each([-1, 1.5, Number.NaN, 501, Number.POSITIVE_INFINITY])(
        "refuses maximumDepth %s",
        (maximumDepth) => {
            expect(() =>
                serializeError(new Error("x"), { maximumDepth }),
            ).toThrow(
                new RangeError(
                    `serializeError: maximumDepth must be a whole number from 0 to 500, received ${maximumDepth}`,
                ),
            );
        },
    );

    it("marks what is past 100,000 values", () => {
        const wide = Object.fromEntries(
            Array.from({ length: 100_000 }, (_, index) => [`k${index}`, 1]),
        );
        const data = serializeError(
            Object.assign(new Error("x"), { wide, status: 500, id: "r" }),
        );
        expect(Object.values(data.wide as object).at(-1)).toBe("[Truncated]");
        expect(data.status).toBe("[Truncated]");
        expect(data).not.toHaveProperty("id");
        expect(data).not.toHaveProperty("cause");
    });

    it.each([
        "passwd",
        "passphrase",
        "private_key",
        "credentials",
        "secretAccessKey",
        "accessKey",
        "sessionId",
        "pass",
        "dbPass",
        "SMTP_PASS",
        "DBPass",
        "SMTPPass",
        "userPASS",
        "signingKey",
        "encryption_key",
        "masterKey",
        "accessTokens",
        "refreshTokens",
        "sessionTokens",
        "idTokens",
        "id_tokens",
        "bearer",
        "authBearer",
        "basicAuth",
        "proxyAuth",
        "auth_header",
        "apiTokens",
        "authTokens",
        "accountKey",
        "appKey",
        "authKey",
        "clientKey",
        "functionsKey",
        "hmacKey",
        "jwtKey",
        "serviceRoleKey",
        "sessionKey",
        "Ocp-Apim-Subscription-Key",
        "userpass",
        "cvv",
        "card_cvc",
        "otp",
        "totp",
        "codeVerifier",
        "client_assertion",
        "SAMLResponse",
        "samlAssertion",
        "deviceCode",
        "recoveryCode",
        "backup_codes",
        "pw",
        "dbPw",
        "DB_PW",
        "pswd",
        "redisAuth",
        "client-key-data",
        "otpCode",
        "DBPASS",
        "dbpass",
        "PGPASS",
        "SMTPPASS",
        "accessKeys",
        "accountKeys",
        "appKeys",
        "authKeys",
        "clientKeys",
        "encryptionKeys",
        "functionsKeys",
        "hmacKeys",
        "jwtKeys",
        "masterKeys",
        "serviceRoleKeys",
        "sessionKeys",
        "signingKeys",
        "subscriptionKeys",
        "SIGNING_KEYS",
        "user[token]",
        "user[auth]",
        "user[idTokens]",
        "user[pass]",
        "token[0]",
        "token[]",
        "user[api_key][value]",
        "apiKey2",
        "API_KEY_2",
        "token2",
        "accessTokens1",
        "idTokens2",
        "jwt1",
        "dbPass2",
        "db_pass_2",
        "PASS2",
        "pw-2",
        "user[token2]",
    ])("leaves out %s", (key) => {
        const error = Object.assign(new Error("x"), { [key]: "s" });
        expect(serializeError(error)).not.toHaveProperty(key);
    });

    it.each([
        "bypass",
        "BYPASS",
        "compass",
        "passed",
        "maxTokens",
        "validTokens",
        "bearerFormat",
        "signingKeyId",
        "oauth",
        "pin",
        "session",
        "signature",
        "accessKeyId",
        "mapKey",
        "primaryKey",
        "primaryKeys",
        "keys",
        "accessKeyIds",
        "statusCode",
        "httpw",
        "HTTPW",
        "user[name]",
        "filter[bypass][]",
        "auth0",
        "bypass2",
        "maxTokens2",
        "signingKeyId2",
        "tokenHash",
        "address2",
    ])("keeps %s", (key) => {
        const error = Object.assign(new Error("x"), { [key]: "s" });
        expect(serializeError(error)).toHaveProperty(key, "s");
    });

    it("leaves out connection strings, passcodes, JWTs and auth", () => {
        const data = serializeError(
            Object.assign(new Error("x"), {
                auth: "user:pass",
                connectionString: "a",
                DB_CONNECTION_STRING: "b",
                passcode: "c",
                jwt: "d",
                userJwt: "e",
                author: "ann",
            }),
        );
        expect(data).toEqual({ name: "Error", message: "x", author: "ann" });
    });

    it.each([
        "stack",
        "stackTrace",
        "componentStack",
        "stacktrace",
        "stack_trace",
        "StackTrace",
    ])("leaves `%s` out of every object unless asked", (key) => {
        const trace = "\n    at App (/srv/app.js:1:2)";
        const body = { message: "Boom", [key]: trace };
        const inputs = [
            body,
            { [key]: [trace], status: 500 },
            new Error("outer", { cause: body }),
            Object.assign(new Error("x"), { [key]: trace, info: body }),
            new Map([[key, trace]]),
            new Map<unknown, unknown>([
                [7, "a"],
                [key, trace],
            ]),
        ];
        for (const input of inputs) {
            expect(JSON.stringify(serializeError(input))).not.toContain("/srv");
            expect(
                JSON.stringify(serializeError(input, { includeStack: true })),
            ).toContain("/srv");
        }
    });

    it("writes a name or message that is not text as the default", () => {
        const error = Object.assign(new Error("x"), { name: 1, message: 2 });
        expect(serializeError(error)).toStrictEqual({
            name: "Error",
            message: "",
        });
    });

    it("keeps a number code", () => {
        const error = Object.assign(new Error("x"), { code: 0 });
        expect(serializeError(error)).toStrictEqual({
            name: "Error",
            message: "x",
            code: 0,
        });
    });

    it("leaves out a code of an error that is not text or a number", () => {
        const error = Object.assign(new Error("x"), { code: { id: 1 } });
        expect(serializeError(error)).toStrictEqual({
            name: "Error",
            message: "x",
        });
    });

    it("keeps aggregated errors one level below their error", () => {
        const error = new AggregateError([new Error("a"), "b"], "all");
        expect(serializeError(error, { maximumDepth: 1 }).errors).toStrictEqual(
            [{ name: "Error", message: "a" }, "b"],
        );
        expect(serializeError(error, { maximumDepth: 0 }).errors).toStrictEqual(
            ["[Truncated]", "b"],
        );
    });

    it("counts a level for any other `errors`", () => {
        const list = Object.assign(new Error("x"), {
            body: { errors: [{ id: 1 }] },
        });
        expect(serializeError(list, { maximumDepth: 2 }).body).toStrictEqual({
            errors: ["[Truncated]"],
        });
        const errors = { email: { id: 1 } };
        const fields = Object.assign(new Error("x"), { errors });
        expect(
            serializeError(fields, { maximumDepth: 1 }).errors,
        ).toStrictEqual({
            email: "[Truncated]",
        });
    });

    it("accepts a maximumDepth of 500", () => {
        let error = new Error("leaf");
        for (let index = 0; index < 500; index += 1) {
            error = new Error("up", { cause: error });
        }
        const text = JSON.stringify(
            serializeError(error, { maximumDepth: 500 }),
        );
        expect(text).toContain("leaf");
        expect(text).not.toContain("[Truncated]");
    });

    it("leaves out `apiKeys`, not `tokens`", () => {
        const data = serializeError(
            Object.assign(new Error("x"), {
                apiKeys: ["k"],
                "x-api-keys": "k",
                tokens: 5,
            }),
        );
        expect(data).toEqual({ name: "Error", message: "x", tokens: 5 });
    });

    it("writes Headers as an object without the secret ones", () => {
        const headers = new Headers({
            accept: "json",
            authorization: "Bearer t",
            cookie: "a=1",
            "x-api-key": "k",
        });
        const data = serializeError(Object.assign(new Error("x"), { headers }));
        expect(data.headers).toStrictEqual({ accept: "json" });
    });

    it("writes URLSearchParams as an object without the secret ones", () => {
        const params = new URLSearchParams([
            ["tag", "a"],
            ["page", "1"],
            ["tag", "b"],
            ["tag", "c"],
            ["access_token", "s"],
            ["user[token]", "s"],
            ["user[pass]", "s"],
            ["user[name]", "ann"],
        ]);
        const text = params.toString();
        const error = Object.assign(new Error("x"), {
            params,
            empty: new URLSearchParams(),
        });
        expect(serializeError(error)).toStrictEqual({
            name: "Error",
            message: "x",
            params: { tag: ["a", "b", "c"], page: "1", "user[name]": "ann" },
            empty: {},
        });
        expect(params.toString()).toBe(text);
    });

    it("writes FormData as an empty object", () => {
        const body = new FormData();
        body.append("name", "ann");
        const error = Object.assign(new Error("x"), { body });
        expect(serializeError(error).body).toStrictEqual({});
    });

    it("writes an object where there is no `Headers`, such as in jsdom", () => {
        vi.stubGlobal("Headers", undefined);
        const error = Object.assign(new Error("x"), { body: { id: 1 } });
        expect(serializeError(error).body).toStrictEqual({ id: 1 });
    });

    it("writes a Map as an object or a list of entries, a Set as a list", () => {
        const data = serializeError(
            Object.assign(new Error("x"), {
                byName: new Map([
                    ["ann", 1],
                    ["password", 2],
                ]),
                byId: new Map<unknown, string>([
                    [7, "a"],
                    ["token", "b"],
                ]),
                tags: new Set(["a"]),
            }),
        );
        expect(data).toMatchObject({ tags: ["a"] });
        expect(data.byName).toEqual({ ann: 1 });
        expect(data.byId).toEqual([[7, "a"]]);
    });

    it("leaves out the raw headers of a Node request and response", () => {
        const error = Object.assign(new Error("Request failed"), {
            request: {
                _header: "GET / HTTP/1.1\r\nAuthorization: Bearer sk-1\r\n",
                res: { statusCode: 401, rawHeaders: ["Set-Cookie", "id=1"] },
            },
        });
        expect(serializeError(error)).toMatchObject({
            request: { res: { statusCode: 401 } },
        });
        expect(JSON.stringify(serializeError(error))).not.toMatch(/sk-1|id=1/);
    });

    it("leaves out the private key next to a certificate", () => {
        const server = { cert: "c", key: "k", pfx: "p", listening: true };
        const error = Object.assign(new Error("x"), {
            req: { socket: { server } },
            ssl: { ca: "a", cert: "c", key: "k" },
            entry: { key: "user:7", value: 1 },
        });
        expect(serializeError(error)).toStrictEqual({
            name: "Error",
            message: "x",
            req: { socket: { server: { cert: "c", listening: true } } },
            ssl: { ca: "a", cert: "c" },
            entry: { key: "user:7", value: 1 },
        });
    });

    it("leaves out the unsent text and the agent of a Node request", () => {
        const text = "GET / HTTP/1.1\r\nAuthorization: Bearer sk-1\r\n";
        const agent = {
            options: { key: "-----BEGIN PRIVATE KEY-----" },
            sockets: { "a.test:443:": [{ _httpMessage: { path: text } }] },
            freeSockets: {},
        };
        const error = Object.assign(new Error("Request failed"), {
            config: { httpsAgent: agent },
            request: {
                method: "GET",
                agent,
                outputData: [{ data: text }],
                socket: { connecting: true, _pendingData: [{ chunk: text }] },
            },
        });
        expect(serializeError(error)).toStrictEqual({
            name: "Error",
            message: "Request failed",
            config: {},
            request: { method: "GET", socket: { connecting: true } },
        });
    });
});

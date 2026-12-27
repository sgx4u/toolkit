import { describe, expect, it } from "vitest";
import { maskValues } from "./mask-values.js";

describe("maskValues", () => {
    it("masks keys at any depth", () => {
        const object = Object.freeze({
            user: "ann",
            auth: Object.freeze({ token: "abc" }),
            list: [{ token: "d" }],
        });

        expect(maskValues({ object, keys: ["token"] })).toEqual({
            user: "ann",
            auth: { token: "***" },
            list: [{ token: "***" }],
        });
    });

    it("does not take an array index for a key", () => {
        expect(
            maskValues({ object: { list: ["a"], 0: "b" }, keys: ["0"] }),
        ).toEqual({ list: ["a"], 0: "***" });
    });

    it("masks a named property of an array", () => {
        const list = Object.assign(["a"], { token: "s" });

        expect(
            maskValues({ object: { list }, keys: ["token"] }).list.token,
        ).toBe("***");
    });

    it("masks paths with a chosen text", () => {
        expect(
            maskValues({
                object: { card: ["4111", "x"] },
                paths: ["card[0]", "card.9"],
                mask: "-",
            }),
        ).toEqual({ card: ["-", "x"] });
    });

    it("masks inside a cycle and below the depth limit", () => {
        const object: Record<string, unknown> = { token: "a" };
        object["self"] = object;
        const result = maskValues({ object, keys: ["token"] });

        expect(result["self"]).toBe(result);

        let deep: Record<string, unknown> = { note: "secret" };
        for (let level = 0; level < 600; level += 1) deep = { next: deep };
        expect(
            JSON.stringify(maskValues({ object: deep, keys: ["token"] })),
        ).not.toContain("secret");
    });

    it("masks inside class instances, which become plain objects", () => {
        class User {
            name = "Ann";
            password = "x";
            auth = { token: "t" };
        }
        const result = maskValues({
            object: { users: [new User()] },
            keys: ["password"],
            paths: ["users[0].auth.token"],
        });

        expect(result).toStrictEqual({
            users: [{ name: "Ann", password: "***", auth: { token: "***" } }],
        });
        expect(
            maskValues({ object: new User(), keys: ["password"] }),
        ).toStrictEqual({ name: "Ann", password: "***", auth: { token: "t" } });
    });

    it("reads an instance through toJSON and keeps the message of an error", () => {
        class Account {
            hash = "h";
            token = "t";
            toJSON(): object {
                return { token: this.token };
            }
        }
        class Own {
            token = "t";
            toJSON(): this {
                return this;
            }
        }
        const error = Object.assign(new Error("failed"), { token: "t" });
        const result = maskValues({
            object: { account: new Account(), own: new Own(), error },
            keys: ["token"],
        });

        expect(result.account).toStrictEqual({ token: "***" });
        expect(result.own).toStrictEqual({ token: "***" });
        expect(result.error).toMatchObject({
            name: "Error",
            message: "failed",
            token: "***",
        });
    });

    it("keeps built-in values as they are", () => {
        const object = {
            at: new Date(0),
            set: new Set([1]),
            bytes: new Uint8Array([1]),
            run: (): void => {},
        };
        const result = maskValues({ object, keys: ["password"] });

        expect(result.at).toBe(object.at);
        expect(result.set).toBe(object.set);
        expect(result.bytes).toBe(object.bytes);
        expect(result.run).toBe(object.run);
    });

    it.each(["ann", 7, false, null])(
        "puts what toJSON writes, %o, in place of an instance",
        (written) => {
            class User {
                name = "ann";
                password = "s3cret";
                toJSON(): unknown {
                    return written;
                }
            }

            expect(
                maskValues({ object: { u: new User() }, keys: ["password"] }),
            ).toStrictEqual({ u: written });
        },
    );

    it("keeps and masks the cause and the inner errors", () => {
        const error = new Error("failed", { cause: { token: "abc" } });
        const many = new AggregateError([error], "all");

        const result = maskValues({
            object: { many },
            keys: ["token", "stack"],
        }) as unknown as { many: { errors: { cause: unknown }[] } };

        expect(result.many.errors[0]!.cause).toEqual({ token: "***" });
    });

    it("masks a path wherever the object that holds it appears", () => {
        const user = { id: 1, password: "x" };

        expect(
            maskValues({
                object: { a: user, b: user, c: { ...user } },
                paths: ["b.password"],
            }),
        ).toEqual({
            a: { id: 1, password: "***" },
            b: { id: 1, password: "***" },
            c: { id: 1, password: "x" },
        });
    });

    it("masks a path where a nested object links back", () => {
        class User {
            password = "x";
            posts: { author: User }[] = [{ author: this }];
        }
        const user = new User();
        const copy = maskValues({ object: user, paths: ["password"] });

        expect(copy.posts[0]!.author).toBe(copy);
        expect(copy.password).toBe("***");
        expect(
            maskValues({ object: { user }, paths: ["user.posts[0]"] }).user
                .posts,
        ).toEqual(["***"]);
    });

    it("masks a path inside what toJSON makes anew on each call", () => {
        class Account {
            hash = "h";
            toJSON(): object {
                return { auth: { token: "t", kind: "k" } };
            }
        }

        expect(
            maskValues({
                object: { account: new Account() },
                paths: ["account.auth.token"],
            }),
        ).toEqual({ account: { auth: { token: "***", kind: "k" } } });
    });

    it("masks a Map and a Headers by key, as plain objects", () => {
        const object = {
            headers: new Headers({ Authorization: "Bearer s", accept: "a" }),
            session: new Map<unknown, unknown>([
                ["token", "s"],
                ["user", new Map([["password", "s"]])],
                [1, "one"],
            ]),
        };

        expect(
            maskValues({
                object,
                keys: ["authorization", "password"],
                paths: ["session.token"],
            }),
        ).toStrictEqual({
            headers: { authorization: "***", accept: "a" },
            session: { token: "***", user: { password: "***" }, 1: "one" },
        });
        expect(object.session.get("token")).toBe("s");
    });

    it("matches the names of a Headers in any case, and no other key", () => {
        const headers = new Headers({ Authorization: "Bearer s", Accept: "a" });
        class Call {
            toJSON(): Headers {
                return headers;
            }
        }
        const masked = { authorization: "***", accept: "a" };

        expect(
            maskValues({
                object: {
                    headers,
                    call: new Call(),
                    plain: { authorization: "p" },
                    map: new Map([["authorization", "m"]]),
                },
                keys: ["AUTHORIZATION"],
            }),
        ).toStrictEqual({
            headers: masked,
            call: masked,
            plain: { authorization: "p" },
            map: { authorization: "m" },
        });
        expect(
            maskValues({
                object: { headers },
                paths: ["headers.Authorization"],
            }),
        ).toStrictEqual({ headers: masked });
        expect(
            maskValues({
                object: { plain: { authorization: "p" } },
                paths: ["plain.Authorization"],
            }),
        ).toEqual({ plain: { authorization: "p" } });
    });

    it("masks a FormData by key, as a plain object that keeps its files", () => {
        const body = new FormData();
        body.append("user", "ann");
        body.append("password", "s1");
        body.append("password", "s2");
        body.append("photo", new File(["x"], "a.png"));
        const byKey = maskValues({ object: { body }, keys: ["password"] });

        expect(byKey.body).toStrictEqual({
            user: "ann",
            password: "***",
            photo: body.get("photo"),
        });
        expect(
            maskValues({ object: { body }, paths: ["body.photo"] }).body,
        ).toStrictEqual({ user: "ann", password: "s2", photo: "***" });
        expect(body.getAll("password")).toEqual(["s1", "s2"]);
    });

    it("masks a URLSearchParams by key, as a plain object", () => {
        const body = new URLSearchParams(
            "client_secret=s1&client_secret=s2&tag=a&tag=b&Tag=c",
        );

        expect(
            maskValues({
                object: { body, empty: new URLSearchParams() },
                keys: ["client_secret"],
            }),
        ).toStrictEqual({
            body: { client_secret: "***", tag: "b", Tag: "c" },
            empty: {},
        });
        expect(
            maskValues({ object: { body }, paths: ["body.tag"] }).body,
        ).toMatchObject({ tag: "***", Tag: "c" });
        expect(body.getAll("client_secret")).toEqual(["s1", "s2"]);
    });

    it("reads a Map that toJSON returns, one that holds itself, and any key", () => {
        class Account {
            token = "s";
            toJSON(): Map<string, string> {
                return new Map([["token", this.token]]);
            }
        }
        const loop = new Map<unknown, unknown>([
            [Object.create(null), 1],
            ["__proto__", 2],
        ]);
        loop.set("self", loop);
        const result = maskValues({
            object: { account: new Account(), loop, empty: new Map() },
            keys: ["token"],
        }) as unknown as Record<string, Record<string, unknown>>;

        expect(result["account"]).toStrictEqual({ token: "***" });
        expect(result["empty"]).toStrictEqual({});
        expect(Object.keys(result["loop"]!)).toEqual([
            "[object Object]",
            "__proto__",
            "self",
        ]);
        expect(result["loop"]!["self"]).toBe(result["loop"]);
    });

    it("masks the stack of an error with its message", () => {
        const object = { error: new Error("card 4111") };
        const byKey = maskValues({ object, keys: ["message"] });
        const byPath = maskValues({ object, paths: ["error.message"] });

        expect(byKey.error.stack).toBe("***");
        expect(byPath.error.stack).toBe("***");
        expect(byPath.error.name).toBe("Error");
        expect(maskValues({ object }).error.stack).toBe(object.error.stack);
        expect(
            maskValues({
                object: { message: "m", stack: "s" },
                keys: ["message"],
            }),
        ).toEqual({ message: "***", stack: "s" });
    });

    it("masks a path that goes round a loop", () => {
        const user: Record<string, unknown> = { password: "x" };
        user["self"] = user;

        const result = maskValues({
            object: user,
            paths: ["self.password"],
        }) as { self: { password: string } };

        expect(result.self.password).toBe("***");
    });

    it("keeps a date that toJSON returns", () => {
        class Stamp {
            at = new Date(0);
            toJSON(): Date {
                return this.at;
            }
        }

        expect(maskValues({ object: { stamp: new Stamp() } })).toEqual({
            stamp: new Date(0),
        });
    });

    it("reads a plain object through toJSON and leaves the method out", () => {
        const secret = { id: 1, password: "p" };
        class Own {
            password = "p";
            toJSON = (): object => ({ ...this });
        }
        const object = {
            made: { id: 1, toJSON: () => secret },
            text: { password: "p", toJSON: () => "shown" },
            own: new Own(),
            data: { toJSON: "a value" },
        };
        const byKey = maskValues({ object, keys: ["password"] });
        const byPath = maskValues({ object, paths: ["made.password"] });

        expect(byKey).toStrictEqual({
            made: { id: 1, password: "***" },
            text: "shown",
            own: { password: "***" },
            data: { toJSON: "a value" },
        });
        expect(JSON.parse(JSON.stringify(byKey))).toEqual(byKey);
        expect(byPath.made).toStrictEqual({ id: 1, password: "***" });
    });

    it("masks several paths in one object, and keeps null", () => {
        expect(
            maskValues({
                object: { auth: { token: "t", key: "k", id: 1, none: null } },
                paths: ["auth.token", "auth.key"],
            }),
        ).toEqual({ auth: { token: "***", key: "***", id: 1, none: null } });
    });

    it("reads an error through its own toJSON", () => {
        class RequestError extends Error {
            config = { token: "t" };
            toJSON(): object {
                return { status: 500, config: this.config };
            }
        }

        expect(
            maskValues({
                object: { error: new RequestError("failed") },
                keys: ["token"],
            }),
        ).toStrictEqual({ error: { status: 500, config: { token: "***" } } });
    });

    it("keeps bytes that have a toJSON method, such as a Node Buffer", () => {
        class Bytes extends Uint8Array {
            toJSON(): object {
                return { data: [...this] };
            }
        }
        const bytes = new Bytes([1, 2]);

        expect(maskValues({ object: { bytes } }).bytes).toBe(bytes);
    });

    it("masks a path through a getter that builds its object on each read", () => {
        const object = {
            get user(): { name: string; password: string } {
                return { name: "ann", password: "p" };
            },
        };

        expect(maskValues({ object, paths: ["user.password"] })).toEqual({
            user: { name: "ann", password: "***" },
        });
    });

    it("masks the parts of a URL, and leaves out the empty ones", () => {
        const url = new URL(
            "https://ann:s1@example.com:8080/a?token=s2&page=2#top",
        );
        class Link {
            toJSON(): URL {
                return url;
            }
        }
        const masked = {
            protocol: "https:",
            username: "ann",
            password: "***",
            host: "example.com:8080",
            pathname: "/a",
            searchParams: { token: "***", page: "2" },
            hash: "#top",
        };

        expect(
            maskValues({
                object: { url, link: new Link() },
                keys: ["token", "password"],
            }),
        ).toStrictEqual({ url: masked, link: masked });
        expect(
            maskValues({
                object: { url },
                paths: ["url.searchParams.token", "url.password"],
            }),
        ).toStrictEqual({ url: masked });
        expect(
            maskValues({
                object: new URL("https://example.com"),
                keys: ["password"],
            }),
        ).toStrictEqual({
            protocol: "https:",
            host: "example.com",
            pathname: "/",
            searchParams: {},
        });
        expect(url.searchParams.get("token")).toBe("s2");
    });

    it("masks a Request and a Response, without their body", () => {
        const request = new Request("https://example.com/a?token=s1", {
            method: "POST",
            headers: { Authorization: "Bearer s2", accept: "a" },
            body: "s3",
        });
        const response = new Response("s4", {
            status: 201,
            headers: { "Set-Cookie": "id=s5" },
        });
        const result = maskValues({
            object: { request, response },
            keys: ["token", "Authorization", "set-cookie"],
        });

        expect(result).toMatchObject({
            request: {
                method: "POST",
                url: { host: "example.com", searchParams: { token: "***" } },
                headers: { authorization: "***", accept: "a" },
            },
            response: { status: 201, headers: { "set-cookie": "***" } },
        });
        expect(JSON.stringify(result)).not.toMatch(/s[1-5]/);
        expect(Object.keys(result.response)).toEqual(["status", "headers"]);
        expect(request.bodyUsed).toBe(false);
    });

    it("masks a Node or Express request, which holds its headers twice", () => {
        // Shaped like `IncomingMessage`: `headers` is a getter of the class.
        class IncomingMessage {
            method: string | null = "POST";
            statusCode: number | null = null;
            url = "/a?token=s1&page=2";
            rawHeaders = ["Authorization", "Bearer s2", "X-Name", "名"];
            socket = { secret: "s3" };
            get headers(): Record<string, unknown> {
                return {
                    ":path": "/a?token=s1",
                    authorization: "Bearer s2",
                    "X-Key": "s4",
                    "x-name": "名",
                    "set-cookie": ["id=s5"],
                };
            }
        }
        const request = new IncomingMessage();
        const mounted = Object.assign(new IncomingMessage(), {
            originalUrl: "/api/a?token=s1&page=2",
        });
        const answer = Object.assign(new IncomingMessage(), {
            method: null,
            statusCode: 200,
            url: "",
        });
        const headers = {
            authorization: "***",
            "x-key": "***",
            "x-name": "名",
            "set-cookie": "***",
        };
        const searchParams = { token: "***", page: "2" };
        const result = maskValues({
            object: { request, mounted, answer },
            keys: ["token", "Authorization", "X-KEY", "set-cookie"],
        });

        expect(result).toStrictEqual({
            request: {
                method: "POST",
                url: { pathname: "/a", searchParams },
                headers,
            },
            mounted: {
                method: "POST",
                url: { pathname: "/api/a", searchParams },
                headers,
            },
            answer: { status: 200, headers },
        });
        expect(Object.getOwnPropertySymbols(result.request.headers)).toEqual(
            [],
        );
        expect(
            maskValues({
                object: { request },
                paths: [
                    "request.headers.Authorization",
                    "request.url.searchParams.token",
                ],
            }).request,
        ).toMatchObject({
            url: { pathname: "/a", searchParams },
            headers: { authorization: "***", "x-key": "s4" },
        });
    });

    it("masks a request and a response that Node sends", () => {
        // Shaped like `ClientRequest` and `ServerResponse`, which also hold the headers as text.
        class OutgoingMessage {
            _header = "GET /a HTTP/1.1 Authorization: s1";
            headersSent = true;
            getHeaders(): object {
                return { authorization: "s1", accept: "a" };
            }
        }
        const request = Object.assign(new OutgoingMessage(), {
            method: "GET",
            path: "/a?token=s2",
        });
        const response = Object.assign(new OutgoingMessage(), {
            statusCode: 200,
            req: request,
        });
        const headers = { authorization: "***", accept: "a" };

        expect(
            maskValues({
                object: { request, response },
                keys: ["Authorization", "token"],
            }),
        ).toStrictEqual({
            request: {
                method: "GET",
                url: { pathname: "/a", searchParams: { token: "***" } },
                headers,
            },
            response: { status: 200, headers },
        });
    });

    it("reads another instance with getHeaders by its own properties", () => {
        class Form {
            boundary = "b";
            getHeaders(): object {
                return { accept: "a" };
            }
        }

        expect(maskValues({ object: new Form() })).toStrictEqual({
            boundary: "b",
        });
    });

    it("reads a request that has only headers", () => {
        class Message {
            headers = { cookie: "s1" };
            rawHeaders = ["Cookie", "s1"];
        }

        expect(
            maskValues({ object: new Message(), keys: ["cookie"] }),
        ).toStrictEqual({ headers: { cookie: "***" } });
    });

    it("reads a plain object with rawHeaders by its own keys", () => {
        expect(
            maskValues({
                object: { rawHeaders: ["a", "b"], headers: { token: "t" } },
                keys: ["token"],
            }),
        ).toStrictEqual({ rawHeaders: ["a", "b"], headers: { token: "***" } });
    });
});

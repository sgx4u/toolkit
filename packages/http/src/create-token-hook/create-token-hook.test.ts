import { describe, expect, it, vi } from "vitest";
import { createFetchClient, createTokenHook } from "../index.js";

/** A server that accepts only the token `accepted` returns. */
function server(accepted = () => "new") {
    return vi.fn(async (_url: string, init: RequestInit) => {
        const authorization = new Headers(init.headers).get("authorization");

        return authorization === `Bearer ${accepted()}`
            ? Response.json("ok")
            : new Response(null, { status: 401 });
    });
}

function setup({
    fetch = server(),
    store = { token: "old" } as { token: string | undefined },
    next = "new",
} = {}) {
    const refreshToken = vi.fn(async () => {
        await Promise.resolve();
        store.token = next;
    });
    const hook = createTokenHook({
        getToken: () => store.token,
        refreshToken,
    });
    const api = createFetchClient({
        base: "https://a.com",
        hooks: [hook],
        fetch,
    });

    return { api, fetch, refreshToken, store };
}

describe("createTokenHook", () => {
    it("refreshes after a 401 and sends again", async () => {
        const { api, fetch, refreshToken } = setup();

        await expect(api({ path: "/me", method: "POST" })).resolves.toBe("ok");
        expect(fetch).toHaveBeenCalledTimes(2);
        expect(refreshToken).toHaveBeenCalledOnce();
    });

    it("refreshes but does not send a stream body again", async () => {
        const { api, fetch, store } = setup();

        await expect(
            api({ method: "POST", body: new ReadableStream() }),
        ).rejects.toMatchObject({ status: 401 });
        expect(fetch).toHaveBeenCalledOnce();
        expect(store.token).toBe("new");
    });

    it("shares one refresh between concurrent calls", async () => {
        const { api, fetch, refreshToken } = setup();
        const results = await Promise.all(
            Array.from({ length: 10 }, () => api({})),
        );

        expect(results).toEqual(Array(10).fill("ok"));
        expect(refreshToken).toHaveBeenCalledOnce();
        expect(fetch).toHaveBeenCalledTimes(20);
    });

    it("does not refresh for a late 401 to the old token", async () => {
        let release: () => void = () => {};
        const late = new Promise<void>((resolve) => (release = resolve));
        const answer = server();
        const fetch = vi.fn(async (url: string, init: RequestInit) => {
            const isFirstSlow =
                url.endsWith("/slow") &&
                new Headers(init.headers).get("authorization") === "Bearer old";
            if (isFirstSlow) await late;

            return answer(url, init);
        });
        const { api, refreshToken } = setup({ fetch });
        const slow = api({ path: "/slow" });
        await api({ path: "/fast" });
        release();

        await expect(slow).resolves.toBe("ok");
        expect(refreshToken).toHaveBeenCalledOnce();
    });

    it("needs no second refresh when one ends while the token is read", async () => {
        let token = "old";
        let release: () => void = () => {};
        const slowRead = new Promise<void>((resolve) => (release = resolve));
        let reads = 0;
        const refreshToken = vi.fn(async () => {
            token = "new";
        });
        const hook = createTokenHook({
            // The third read, after the first 401 of B, answers late.
            getToken: async () => {
                const value = token;
                reads += 1;
                if (reads === 3) await slowRead;

                return value;
            },
            refreshToken,
        });
        let releaseA: () => void = () => {};
        const holdA = new Promise<void>((resolve) => (releaseA = resolve));
        const answer = server();
        const api = createFetchClient({
            base: "https://a.com",
            hooks: [hook],
            fetch: async (url, init) => {
                if (url.endsWith("/a")) await holdA;

                return answer(url, init);
            },
        });
        const first = api({ path: "/a" });
        const second = api({ path: "/b" });
        await vi.waitFor(() => expect(reads).toBe(3));
        releaseA();
        await first;
        release();

        await expect(second).resolves.toBe("ok");
        expect(refreshToken).toHaveBeenCalledOnce();
    });

    it("rejects a second 401 without another refresh", async () => {
        const { api, fetch, refreshToken } = setup({
            fetch: server(() => "never"),
        });

        await expect(api({})).rejects.toMatchObject({ status: 401 });
        expect(fetch).toHaveBeenCalledTimes(2);
        expect(refreshToken).toHaveBeenCalledOnce();
    });

    it("does not send again when the token did not change", async () => {
        const { api, fetch } = setup({ next: "old" });

        await expect(api({})).rejects.toMatchObject({ status: 401 });
        expect(fetch).toHaveBeenCalledOnce();
    });

    it("rejects the waiting calls when the refresh fails, then tries again", async () => {
        let token = "old";
        const failure = new TypeError("fetch failed");
        const refreshToken = vi
            .fn(async () => {
                token = "new";
            })
            .mockRejectedValueOnce(failure);
        const api = createFetchClient({
            base: "https://a.com",
            hooks: [createTokenHook({ getToken: () => token, refreshToken })],
            fetch: server(),
        });
        const results = await Promise.allSettled([api({}), api({})]);

        expect(results).toEqual([
            { status: "rejected", reason: failure },
            { status: "rejected", reason: failure },
        ]);
        expect(refreshToken).toHaveBeenCalledOnce();
        await expect(api({})).resolves.toBe("ok");
    });

    it("tries again after a refresh that throws before its promise", async () => {
        let token = "old";
        let refreshes = 0;
        const api = createFetchClient({
            base: "https://a.com",
            hooks: [
                createTokenHook({
                    getToken: () => token,
                    refreshToken: () => {
                        refreshes += 1;
                        if (refreshes === 1) throw new Error("offline");
                        token = "new";

                        return Promise.resolve();
                    },
                }),
            ],
            fetch: server(),
        });

        await expect(api({})).rejects.toThrow("offline");
        await expect(api({})).resolves.toBe("ok");
        expect(refreshes).toBe(2);
    });

    it("refreshes when the token expires while the request is in flight", async () => {
        const store: { token: string | undefined } = { token: "old" };
        const answer = server();
        const fetch = vi.fn(async (url: string, init: RequestInit) => {
            if (store.token === "old") store.token = undefined;

            return answer(url, init);
        });
        const { api, refreshToken } = setup({ fetch, store });

        await expect(api({})).resolves.toBe("ok");
        expect(refreshToken).toHaveBeenCalledOnce();
    });

    it("waits for a running refresh that cleared the token first", async () => {
        let token: string | undefined = "old";
        let release: () => void = () => {};
        const running = new Promise<void>((resolve) => (release = resolve));
        const refreshToken = vi.fn(async () => {
            token = undefined;
            await running;
            token = "new";
        });
        let releaseSecond: () => void = () => {};
        const second = new Promise<void>(
            (resolve) => (releaseSecond = resolve),
        );
        const answer = server();
        const api = createFetchClient({
            base: "https://a.com",
            hooks: [createTokenHook({ getToken: () => token, refreshToken })],
            fetch: async (url, init) => {
                if (url.endsWith("/b")) await second;

                return answer(url, init);
            },
        });
        const results = Promise.all([api({ path: "/a" }), api({ path: "/b" })]);
        await vi.waitFor(() => expect(refreshToken).toHaveBeenCalled());
        releaseSecond();
        await new Promise((resolve) => setTimeout(resolve, 10));
        release();

        await expect(results).resolves.toEqual(["ok", "ok"]);
        expect(refreshToken).toHaveBeenCalledOnce();
    });

    it("sends no header without a token, and does not refresh", async () => {
        for (const token of [undefined, ""]) {
            const { api, fetch, refreshToken } = setup({ store: { token } });

            await expect(api({})).rejects.toMatchObject({ status: 401 });
            expect(
                new Headers(fetch.mock.calls[0]![1].headers).has(
                    "authorization",
                ),
            ).toBe(false);
            expect(refreshToken).not.toHaveBeenCalled();
        }
    });

    it("leaves a given Authorization header alone", async () => {
        const { api, fetch, refreshToken } = setup();

        await expect(
            api({ headers: { Authorization: "Basic a" } }),
        ).rejects.toMatchObject({ status: 401 });
        expect(fetch).toHaveBeenCalledOnce();
        expect(refreshToken).not.toHaveBeenCalled();
    });

    it("works without refreshToken", async () => {
        const api = createFetchClient({
            base: "https://a.com",
            hooks: [createTokenHook({ getToken: () => "old" })],
            fetch: server(),
        });

        await expect(api({})).rejects.toMatchObject({ status: 401 });
    });

    it("keeps a token the platform refuses out of the error", async () => {
        const api = createFetchClient({
            base: "https://a.com",
            hooks: [createTokenHook({ getToken: () => "SECRET\ndef" })],
            fetch: server(),
        });

        await expect(api({})).rejects.toThrow(
            /^Headers\.set: "Bearer \[hidden\]" is an invalid header value\.$/,
        );
    });
});

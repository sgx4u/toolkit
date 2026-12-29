import { redactError } from "../utils/redact.util.js";
import type { FetchHookType } from "../create-fetch-client/create-fetch-client.type.js";
import type { CreateTokenHookArgumentsType } from "./create-token-hook.type.js";

/**
 * Creates a hook that sends a bearer token and replaces it after a 401.
 *
 * Every send gets `Authorization: Bearer <token>`, unless `getToken` gives
 * `undefined` or `""`, or the request has an `Authorization` header already.
 * A 401 to such a send refreshes nothing, so return an expired token rather
 * than `undefined` for the hook to replace it.
 * On a 401 to a token the hook sent, the request is sent once more: with the
 * newer token when `getToken` already has one, else after `refreshToken`, and
 * only if that changed the token. A stream body can be read only once, so such
 * a request is not sent again: the token is replaced and the call rejects with
 * the 401. Calls that get a 401 together share one refresh. A failed refresh
 * rejects the calls that wait for it with its error, and the next 401 tries
 * again. A 401 to the second send rejects with its `HttpError` and refreshes
 * nothing.
 *
 * The token goes to whatever URL the request has, so give the client a `base`.
 *
 * `refreshToken` must use a client without this hook, or it waits for itself.
 *
 * @returns A hook for the `hooks` of a client.
 * @example
 * let token = "old";
 * const hook = createTokenHook({
 *     getToken: () => token,
 *     refreshToken: async () => { token = "new"; },
 * });
 * const api = createFetchClient({
 *     base: "https://a.com",
 *     hooks: [hook],
 *     fetch: async (_url, init) =>
 *         new Headers(init.headers).get("authorization") === "Bearer new"
 *             ? Response.json("ok")
 *             : new Response(null, { status: 401 }),
 * });
 * await api({ path: "/me" }) // "ok"
 * @see {@link createFetchClient} The client that runs the hook.
 */
export function createTokenHook({
    getToken,
    refreshToken,
}: CreateTokenHookArgumentsType): FetchHookType {
    const sent = new WeakMap<Headers, { token: string; header: string }>();
    let refreshing: Promise<void> | undefined;
    let refreshCount = 0;

    /** Whether `getToken` holds a token other than the refused one. */
    async function replaceToken(refused: string): Promise<boolean> {
        const countBefore = refreshCount;
        let token = await getToken();
        // No token is not a newer one: it expired, or a refresh cleared it.
        if ((!token || token === refused) && refreshToken !== undefined) {
            // A refresh that ended while the token was read is enough: a
            // second one with a rotated refresh token can sign the user out.
            if (countBefore === refreshCount) {
                refreshing ??= refresh(refreshToken);
            }

            await refreshing;
            token = await getToken();
        }

        return Boolean(token) && token !== refused;
    }

    /** Runs one refresh that the calls of the moment share. */
    async function refresh(run: () => Promise<void>): Promise<void> {
        try {
            // `run` starts after `refreshing` is assigned, so that a
            // synchronous throw is cleared too.
            await Promise.resolve().then(run);
            refreshCount += 1;
        } finally {
            refreshing = undefined;
        }
    }

    return {
        async onRequest({ headers }) {
            if (headers.has("authorization")) return;
            const token = await getToken();
            if (!token) return;
            try {
                headers.set("authorization", `Bearer ${token}`);
            } catch (error) {
                throw redactError(error, [[token.trim(), "[hidden]"]]);
            }

            sent.set(headers, {
                token,
                header: headers.get("authorization")!,
            });
        },
        async onResponse({ headers, response, isResend }) {
            const own = sent.get(headers);
            if (
                response.status !== 401 ||
                isResend ||
                own === undefined ||
                headers.get("authorization") !== own.header
            ) {
                return undefined;
            }

            return (await replaceToken(own.token)) ? "retry" : undefined;
        },
    };
}

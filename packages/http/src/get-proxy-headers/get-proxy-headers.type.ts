import type { HeadersInputType } from "../headers-to-object/headers-to-object.type.js";

/** Arguments for {@link getProxyHeaders}. */
export type GetProxyHeadersArgumentsType = {
    /** The headers that arrived: of the client's request or of the answer. */
    headers: HeadersInputType;
    /**
     * `"request"` for headers you send on to another server, `"response"` for
     * headers of its answer that you send back to the client.
     */
    type: "request" | "response";
};

import type { AsyncItemsType } from "@sgx4u/async";

/** Arguments for {@link readServerSentEvents}. */
export type ReadServerSentEventsArgumentsType = {
    /**
     * A response of `fetch`, a stream of its bytes or text, or an async
     * iterable of them, such as a Node request.
     */
    source: Response | AsyncItemsType<string | Uint8Array>;
    /** Stops the read: the loop rejects with the abort reason. */
    signal?: AbortSignal;
    /**
     * The most characters one event may hold: its data and the line being
     * read. A number above 0, or `Infinity` for no limit.
     *
     * @defaultValue 10000000
     */
    maximumEventSize?: number;
};

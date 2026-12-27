/** The error for a response that is not an event stream. */
export type ServerSentEventResponseErrorType = Error & {
    /** Always `"ServerSentEventResponseError"`. */
    name: "ServerSentEventResponseError";
    /** The HTTP status of the response. */
    status: number;
    /**
     * The response. In an error that is thrown its body is unread, so you can
     * read the server's message.
     */
    response: Response;
};

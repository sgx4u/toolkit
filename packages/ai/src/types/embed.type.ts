/**
 * Your call to an embedding model: one vector for each text, in the same
 * order. Give `signal` to the request, so that it can be stopped.
 */
export type EmbedType<Vector> = (
    texts: string[],
    context: { signal: AbortSignal },
) => Promise<readonly Vector[]>;

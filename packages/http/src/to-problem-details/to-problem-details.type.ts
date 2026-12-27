/** An RFC 9457 problem details object. */
export type ProblemDetailsType = {
    /** A URI that names the kind of problem. */
    type?: string;
    /** A short name of the kind of problem. */
    title?: string;
    /** The status code. */
    status?: number;
    /** What went wrong this time. */
    detail?: string;
    /** A URI that names this occurrence. */
    instance?: string;
    /** Extension members. */
    [name: string]: unknown;
};

/** One function that takes an options object. */
export type OptionsContractEntryType = {
    /** Name the function puts at the start of its error message. */
    name: string;
    /**
     * Name of the options parameter in the error message, such as `options`.
     */
    parameter: string;
    /** The function. Wrap it when the options are not its first argument. */
    call: (options: never) => unknown;
};

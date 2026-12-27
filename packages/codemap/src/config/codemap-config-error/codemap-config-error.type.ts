/** One problem in a config file. */
export type ConfigIssueType = {
    /** The key path of the bad value, such as `packages[0].id`, or `config` for the whole file. */
    path: string;

    /** The rule the value broke, such as `must start with "pkg:"`. */
    message: string;
};

/** Arguments of `wrapUntrustedText`. */
export type WrapUntrustedTextArgumentsType = {
    /** The text someone else wrote, such as a web page or an email. */
    text: string;
    /**
     * The tag name: letters, digits, `_`, `.` and `-`, starting with a letter
     * or `_`.
     *
     * @defaultValue `"untrusted_text"`
     */
    tag?: string;
};

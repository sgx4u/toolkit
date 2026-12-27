/** One value of a parsed form. */
export type FormParsedValueType =
    string | File | FormParsedValueType[] | FormParsedType;

/** The names and values of a parsed form. */
export type FormParsedType = {
    [name: string]: FormParsedValueType;
};

/** Arguments of `parseFormData`. */
export type ParseFormDataArgumentsType = {
    /** The form, such as `await request.formData()`. */
    formData: FormData;
    /**
     * How lists are written: `"bracket"` also reads one `tag[]` as a list.
     *
     * @defaultValue "repeat"
     */
    arrayFormat?: "repeat" | "bracket";
    /** Reads `address[city]` as a nested object. */
    nested?: "bracket";
    /**
     * The most keys in brackets after a name, a positive integer or
     * `Infinity`. Read only with `nested`. It counts at most 1,000.
     *
     * @defaultValue 5
     */
    maximumDepth?: number;
    /**
     * The most entries, a positive integer or `Infinity`.
     *
     * @defaultValue 1000
     */
    maximumKeys?: number;
};

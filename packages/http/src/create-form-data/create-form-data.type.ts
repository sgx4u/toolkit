import type { QueryValueType } from "../format-query-string/format-query-string.type.js";

/** A value, a file, a list or a nested object to put into a form. */
export type FormInputValueType =
    QueryValueType | Blob | readonly FormInputValueType[] | FormInputType;

/** The names and values to put into a form. */
export type FormInputType = {
    readonly [name: string]: FormInputValueType;
};

/** Arguments of `createFormData`. */
export type CreateFormDataArgumentsType = {
    /** The names and values, with a `File` or `Blob` where a file goes. */
    values: FormInputType;
    /**
     * How the name of a list is written: `tag` for each item (`"repeat"`), or
     * `tag[]` for each (`"bracket"`), which PHP and Rails read.
     *
     * @defaultValue "repeat"
     */
    arrayFormat?: "repeat" | "bracket";
    /**
     * Writes a nested object as `address[city]`. Without it `values` must be
     * flat.
     */
    nested?: "bracket";
};

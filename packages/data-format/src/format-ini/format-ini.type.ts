/** One value to write. `undefined` is left out and `null` is written empty. */
export type IniInputValueType = string | number | boolean | null | undefined;

/** The keys and values to write. A list writes its key once for each item. */
export type IniInputType = {
    readonly [key: string]: IniInputValueType | readonly IniInputValueType[];
};

/** Arguments of `formatIni`, the shape that `parseIni` returns. */
export type FormatIniArgumentsType = {
    /** The keys above the first section. */
    values?: IniInputType;
    /** The keys of each section, by its name. */
    sections?: { readonly [name: string]: IniInputType };
};

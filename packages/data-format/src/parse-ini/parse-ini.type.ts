/** The keys and values of an INI file, or of one section of it. */
export type IniValuesType = Record<string, string | string[]>;

/** An INI file: the keys above the first section, and the sections. */
export type IniDocumentType = {
    /** The keys above the first section header. */
    values: IniValuesType;
    /** The keys of each section, by its name as written. */
    sections: Record<string, IniValuesType>;
};

/** Arguments of `parseIni`. */
export type ParseIniArgumentsType = {
    /** INI text. */
    text: string;
    /**
     * Whether `;` or `#` after a space ends a value, as in git and MySQL
     * files. Without it `password = a #1` keeps all of `a #1`. A quoted value
     * always keeps what its quotes hold.
     *
     * @defaultValue false
     */
    inlineComments?: boolean;
};

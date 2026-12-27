/** The characters a locale writes numbers with. */
export type LocaleNumberSymbolsType = {
    /** The digits from 0 to 9. */
    digits: string[];
    /** The separator between groups of digits. */
    group: string;
    /** The decimal sign. */
    decimal: string;
    /** The minus sign. */
    minus: string;
    /** The percent sign. */
    percent: string;
};

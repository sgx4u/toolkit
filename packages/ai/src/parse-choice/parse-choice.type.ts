/** Arguments of `parseChoice`. */
export type ParseChoiceArgumentsType = {
    /** The reply of the model. */
    text: string;
    /** The options, in the order `formatChoices` was given them. */
    choices: readonly string[];
};

/** The option a reply picked. */
export type ParsedChoiceType = {
    /** Its position in `choices`. */
    index: number;
    /** Its letter, such as `"A"`. */
    label: string;
    /** Its text. */
    choice: string;
};

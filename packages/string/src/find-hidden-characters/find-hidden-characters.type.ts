import type { HiddenCharacterKindType } from "../types/hidden-character.type.js";

/** Arguments of {@link findHiddenCharacters}. */
export type FindHiddenCharactersArgumentsType = {
    /** The text to search. */
    text: string;

    /**
     * The kinds to look for. An empty list finds nothing.
     * @defaultValue every kind
     */
    kinds?: readonly HiddenCharacterKindType[];
};

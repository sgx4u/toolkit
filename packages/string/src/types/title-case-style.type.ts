/**
 * How `toTitleCase` treats short function words.
 *
 * `"capitalize-every-word"` capitalizes each word. `"apa"` and `"chicago"`
 * keep a small-word list lowercase unless the word is first or last, or starts
 * a hyphenated word.
 */
export type TitleCaseStyleType = "capitalize-every-word" | "apa" | "chicago";

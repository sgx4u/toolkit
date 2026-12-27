/** One subtitle cue. */
export type SubtitleCueType = {
    /** When it shows, in milliseconds from the start. */
    start: number;
    /** When it hides, in milliseconds from the start. */
    end: number;
    /** Its words, one or more lines joined with `\n`. */
    text: string;
    /**
     * Who says it, from the `<v Name>` tag of WebVTT. A cue with more than one
     * voice has `speakers` instead, because its text cannot tell them apart.
     */
    speaker?: string;
    /** Everyone who speaks in a cue with more than one voice, in order. */
    speakers?: string[];
    /** The line above the times: a number in SRT, any name in WebVTT. */
    id?: string;
    /** WebVTT settings after the times, such as `"align:start line:0"`. */
    settings?: string;
};

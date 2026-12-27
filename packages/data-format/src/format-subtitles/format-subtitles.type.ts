import type { SubtitleCueType } from "../types/subtitle-cue.type.js";

/** The arguments of `formatSubtitles`. */
export type FormatSubtitlesArgumentsType = {
    /** The cues, in the order they are written. */
    cues: readonly SubtitleCueType[];
    /** SRT or WebVTT. */
    format: "srt" | "vtt";
};

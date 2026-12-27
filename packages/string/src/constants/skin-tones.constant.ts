/** The skin tones from light to dark, as their modifier characters. */
export const skinToneModifiers = {
    light: "\u{1F3FB}",
    "medium-light": "\u{1F3FC}",
    medium: "\u{1F3FD}",
    "medium-dark": "\u{1F3FE}",
    dark: "\u{1F3FF}",
} as const;

/** The tones in the order of Slack's `:skin-tone-2:` to `:skin-tone-6:`. */
export const slackSkinTones = [
    "light",
    "medium-light",
    "medium",
    "medium-dark",
    "dark",
] as const;

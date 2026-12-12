import { padTwoDigits as pad } from "./english-names.util.js";

/** How an offset is written. */
export type OffsetTextStyleType = "extended" | "basic" | "hours" | "short";

/**
 * Writes a UTC offset.
 *
 * `extended` is `+05:30`, `basic` is `+0530`, `hours` is `+05` and keeps
 * the minutes only when they are not zero, and `short` is `+5:30` or `+5`.
 * The offset is rounded to whole seconds, or to whole minutes for `short`.
 * `extended` and `basic` add the seconds when they are not zero, so the
 * text names the same instant.
 *
 * @param offsetMinutes - Minutes east of UTC. It may have a fraction.
 * @param useZuluForZero - Whether a zero offset is `Z`.
 */
export function formatOffsetText({
    offsetMinutes,
    style,
    useZuluForZero,
}: {
    offsetMinutes: number;
    style: OffsetTextStyleType;
    useZuluForZero: boolean;
}): string {
    const wholeSeconds = Math.round(Math.abs(offsetMinutes) * 60);
    const totalSeconds =
        style === "short" ? Math.round(wholeSeconds / 60) * 60 : wholeSeconds;
    if (totalSeconds === 0 && useZuluForZero) return "Z";

    const sign = offsetMinutes < 0 && totalSeconds > 0 ? "-" : "+";
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (style === "short") {
        return minutes === 0
            ? `${sign}${String(hours)}`
            : `${sign}${String(hours)}:${pad(minutes)}`;
    }

    const separator = style === "extended" ? ":" : "";
    let text = `${sign}${pad(hours)}`;
    if (style !== "hours" || minutes > 0 || seconds > 0) {
        text += `${separator}${pad(minutes)}`;
    }

    if (style !== "hours" && seconds > 0) {
        text += `${separator}${pad(seconds)}`;
    }

    return text;
}

/**
 * Reads `Z`, `+05`, `+05:30`, `+0530`, `+05:30:10`, or `+053010`.
 *
 * @returns Minutes east of UTC, with a fraction for seconds, or
 * `undefined` when the text is not an offset or a field is out of range.
 */
export function parseOffsetText(text: string): number | undefined {
    if (text === "Z" || text === "z") return 0;

    const groups =
        /^(?<sign>[+-])(?<hours>\d{2})(?::(?<colonMinutes>\d{2})(?::(?<colonSeconds>\d{2}))?|(?<basicMinutes>\d{2})(?<basicSeconds>\d{2})?)?$/.exec(
            text,
        )?.groups;
    if (groups === undefined) return undefined;

    const hours = Number(groups.hours);
    const minutes = Number(groups.colonMinutes ?? groups.basicMinutes ?? "0");
    const seconds = Number(groups.colonSeconds ?? groups.basicSeconds ?? "0");
    if (hours > 23 || minutes > 59 || seconds > 59) return undefined;

    const magnitude = hours * 60 + minutes + seconds / 60;
    return groups.sign === "-" ? -magnitude : magnitude;
}

import { readUrl } from "../utils/url-text.util.js";
import type { ParsedVideoUrlType } from "./parse-video-url.type.js";

const youTubeHosts = new Set([
    "youtube.com",
    "youtube-nocookie.com",
    "music.youtube.com",
]);

/**
 * Reads the video that a YouTube or Vimeo address shows, with the address to
 * embed it.
 *
 * The usual forms are read: a watch page, a short link, Shorts, a live stream
 * and an embed address of YouTube, and a page, an unlisted page and a player
 * address of Vimeo. A link without `https://` is read too. A start time in
 * `t`, `start` or a Vimeo `#t=` is given in seconds and kept in `embedUrl`.
 * YouTube is embedded from `youtube-nocookie.com`, which stores nothing before
 * the video plays. Nothing is fetched, so the video may not exist or may not
 * allow embedding.
 *
 * @returns `undefined` for any other address, such as a channel, a playlist or
 * another site.
 * @example
 * parseVideoUrl("https://youtu.be/dQw4w9WgXcQ?t=1m30s")
 * // {
 * //     provider: "youtube",
 * //     id: "dQw4w9WgXcQ",
 * //     startSeconds: 90,
 * //     embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=90",
 * // }
 * parseVideoUrl("https://vimeo.com/76979871")?.embedUrl
 * // "https://player.vimeo.com/video/76979871"
 * parseVideoUrl("https://example.com/video") // undefined
 */
export function parseVideoUrl(text: string): ParsedVideoUrlType | undefined {
    const trimmed = text.trim();
    const url = readUrl(
        /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`,
    );
    if (url === undefined) return undefined;

    const host = url.hostname.replace(/^(?:www|m)\./, "");
    if (host === "vimeo.com" || host === "player.vimeo.com") {
        return readVimeo(url);
    }
    if (host !== "youtu.be" && !youTubeHosts.has(host)) return undefined;

    const [first = "", second = ""] = url.pathname.split("/").slice(1);
    const id =
        host === "youtu.be"
            ? first
            : first === "watch"
              ? (url.searchParams.get("v") ?? "")
              : /^(?:embed|shorts|live|v)$/.test(first)
                ? second
                : "";
    // `embed/videoseries` is a playlist and `embed/live_stream` a channel.
    if (!/^[\w-]{11}$/.test(id) || /^(?:videoseries|live_stream)$/.test(id)) {
        return undefined;
    }

    const startSeconds = readSeconds(
        url.searchParams.get("t") ?? url.searchParams.get("start"),
    );
    const start = startSeconds === undefined ? "" : `?start=${startSeconds}`;

    return {
        provider: "youtube",
        id,
        ...(startSeconds === undefined ? {} : { startSeconds }),
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}${start}`,
    };
}

/** Reads a page or a player address of Vimeo. */
function readVimeo(url: URL): ParsedVideoUrlType | undefined {
    // A video in a channel, a group or an album has more before its number.
    const match =
        /^\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/|album\/\d+\/video\/|showcase\/\d+\/video\/)?(\d+)(?:\/([\da-f]+))?\/?$/.exec(
            url.pathname,
        );
    if (match === null) return undefined;

    const id = match[1]!;
    // An unlisted video plays only with the hash of its address.
    const hash = match[2] ?? url.searchParams.get("h") ?? "";
    const query = /^[\da-f]+$/.test(hash) ? `?h=${hash}` : "";
    const startSeconds = readSeconds(/[#&]t=(\w+)/.exec(url.hash)?.[1] ?? null);
    const start = startSeconds === undefined ? "" : `#t=${startSeconds}s`;

    return {
        provider: "vimeo",
        id,
        ...(startSeconds === undefined ? {} : { startSeconds }),
        embedUrl: `https://player.vimeo.com/video/${id}${query}${start}`,
    };
}

/** Reads `90`, `90s`, `1m30s` or `1h2m3s`. Nothing and 0 give `undefined`. */
function readSeconds(text: string | null): number | undefined {
    const match = /^(?:(\d{1,4})h)?(?:(\d{1,5})m)?(?:(\d{1,6})s?)?$/.exec(
        text ?? "",
    );
    if (match === null) return undefined;

    const [hours, minutes, seconds] = match
        .slice(1)
        .map((part) => Number(part ?? 0));

    return hours! * 3600 + minutes! * 60 + seconds! || undefined;
}

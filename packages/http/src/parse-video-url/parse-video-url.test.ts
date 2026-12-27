import { describe, expect, it } from "vitest";
import { parseVideoUrl } from "./parse-video-url.js";

const id = "dQw4w9WgXcQ";

describe("parseVideoUrl", () => {
    it.each([
        `https://www.youtube.com/watch?v=${id}`,
        `https://youtube.com/watch?list=PL1&v=${id}&index=2`,
        `https://m.youtube.com/watch?v=${id}&feature=share`,
        `https://music.youtube.com/watch?v=${id}`,
        `https://youtu.be/${id}?si=abc`,
        `https://www.youtube.com/shorts/${id}`,
        `https://www.youtube.com/live/${id}`,
        `https://www.youtube.com/embed/${id}`,
        `https://www.youtube-nocookie.com/embed/${id}`,
        ` youtu.be/${id} `,
        `http://youtu.be/${id}/`,
    ])("reads %s", (text) => {
        expect(parseVideoUrl(text)).toEqual({
            provider: "youtube",
            id,
            embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        });
    });

    it.each([
        ["t=90", 90],
        ["t=90s", 90],
        ["t=1h2m3s", 3723],
        ["start=5", 5],
    ])("reads the start time %s", (query, startSeconds) => {
        expect(parseVideoUrl(`https://youtu.be/${id}?${query}`)).toEqual({
            provider: "youtube",
            id,
            startSeconds,
            embedUrl: `https://www.youtube-nocookie.com/embed/${id}?start=${startSeconds}`,
        });
    });

    it("passes over a start time that is not one", () => {
        for (const time of ["", "0", "abc", "1x"]) {
            expect(
                parseVideoUrl(`https://youtu.be/${id}?t=${time}`),
            ).not.toHaveProperty("startSeconds");
        }
    });

    it.each([
        ["https://vimeo.com/76979871", "76979871"],
        ["https://player.vimeo.com/video/76979871", "76979871"],
        ["https://vimeo.com/channels/staffpicks/76979871", "76979871"],
        ["https://vimeo.com/groups/a/videos/76979871", "76979871"],
        ["https://vimeo.com/76979871/ab12cd34ef", "76979871?h=ab12cd34ef"],
        ["https://player.vimeo.com/video/1?h=ab12", "1?h=ab12"],
        ["https://vimeo.com/1#t=1m5s", "1#t=65s"],
    ])("reads %s", (text, embed) => {
        expect(parseVideoUrl(text)).toMatchObject({
            provider: "vimeo",
            embedUrl: `https://player.vimeo.com/video/${embed}`,
        });
    });

    it.each([
        "",
        "hello",
        "https://example.com/watch?v=dQw4w9WgXcQ",
        "https://youtube.com.example.com/watch?v=dQw4w9WgXcQ",
        "https://www.youtube.com/@channel",
        "https://www.youtube.com/watch?v=short",
        "https://www.youtube.com/playlist?list=PL1",
        "https://www.youtube.com/embed/videoseries?list=PL1",
        "https://www.youtube.com/embed/live_stream?channel=x",
        "https://vimeo.com/about",
        "javascript:alert(1)",
        "https://[",
    ])("gives undefined for %j", (text) => {
        expect(parseVideoUrl(text)).toBeUndefined();
    });
});

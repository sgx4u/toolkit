import { describe, expect, it } from "vitest";
import { parseUserAgent } from "./parse-user-agent.js";

const webKit = "AppleWebKit/537.36 (KHTML, like Gecko)";

describe("parseUserAgent", () => {
    it.each([
        [
            "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
            ["Safari", "18.1", "iOS", "18.1", "mobile"],
        ],
        [
            "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1",
            ["Chrome", "131.0.6778.73", "iOS", "17.5", "tablet"],
        ],
        [
            `Mozilla/5.0 (Linux; Android 10; K) ${webKit} SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36`,
            ["Samsung Internet", "27.0", "Android", "10", "mobile"],
        ],
        [
            `Mozilla/5.0 (Linux; Android 13; SM-X700) ${webKit} Chrome/131.0.0.0 Safari/537.36`,
            ["Chrome", "131.0.0.0", "Android", "13", "tablet"],
        ],
        [
            `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${webKit} Chrome/131.0.0.0 Safari/537.36 OPR/116.0.0.0`,
            ["Opera", "116.0.0.0", "macOS", "10.15.7", "desktop"],
        ],
        [
            "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
            ["Firefox", "133.0", "Linux", undefined, "desktop"],
        ],
        [
            `Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) ${webKit} Chrome/131.0.0.0 Safari/537.36`,
            ["Chrome", "131.0.0.0", "ChromeOS", "14541.0.0", "desktop"],
        ],
        [
            `Mozilla/5.0 (X11; Linux x86_64) ${webKit} Ubuntu Chromium/90.0.4430.93 Chrome/90.0.4430.93 Safari/537.36`,
            ["Chromium", "90.0.4430.93", "Linux", undefined, "desktop"],
        ],
        [
            "Mozilla/5.0 (Windows NT 6.1; Trident/7.0; rv:11.0) like Gecko",
            ["Internet Explorer", "11.0", "Windows", "7", "desktop"],
        ],
    ])("reads %s", (userAgent, expected) => {
        const [browser, browserVersion, operatingSystem, version, deviceType] =
            expected;

        expect(parseUserAgent(userAgent)).toEqual({
            isBot: false,
            browser,
            browserVersion,
            operatingSystem,
            ...(version === undefined
                ? {}
                : { operatingSystemVersion: version }),
            deviceType,
        });
    });

    it.each([
        "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
        "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)",
        "Mozilla/5.0 (compatible; Baiduspider/2.0)",
        "facebookexternalhit/1.1",
        "Slackbot-LinkExpanding 1.0",
        "Mozilla/5.0+(compatible; UptimeRobot/2.0)",
        "curl/8.7.1",
        "meta-externalagent/1.1",
        "python-httpx/0.27.0",
        "Python/3.11 aiohttp/3.9",
        "node",
        "undici",
        "Deno/2.1.0",
        "Bun/1.1.38",
        `Mozilla/5.0 ${webKit} HeadlessChrome/131.0.0.0 Safari/537.36`,
    ])("knows the bot %s", (userAgent) => {
        expect(parseUserAgent(userAgent).isBot).toBe(true);
    });

    it("does not call a Cubot phone a bot", () => {
        expect(
            parseUserAgent(
                `Mozilla/5.0 (Linux; Android 12; CUBOT P60) ${webKit} Chrome/120.0 Mobile Safari/537.36`,
            ).isBot,
        ).toBe(false);
    });

    it("names no device for a TV and nothing for unknown text", () => {
        expect(
            parseUserAgent("Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0)")
                .deviceType,
        ).toBeUndefined();
        expect(parseUserAgent("something")).toEqual({ isBot: false });
        expect(parseUserAgent("Mozilla/5.0 (Windows)")).toEqual({
            isBot: false,
            operatingSystem: "Windows",
            deviceType: "desktop",
        });
    });

    it("reads the first 1024 characters", () => {
        const agent = "Firefox/140.0";
        const read = (length: number) =>
            parseUserAgent(agent.padStart(length)).browser;
        expect(read(1024)).toBe("Firefox");
        expect(read(1100)).toBeUndefined();
    });
});

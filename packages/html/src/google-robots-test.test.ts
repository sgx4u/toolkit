/*
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * The cases below come from `robots_test.cc` of
 * https://github.com/google/robotstxt. They are changed: rewritten as data in
 * TypeScript, and where this package answers differently the expected value is
 * this package's and a comment says why.
 *
 * Left out: the cases about a line without a colon being accepted, about lines
 * longer than 16,664 bytes (`GoogleOnly_LineTooLong`), about `index.html`
 * standing for its directory (`GoogleOnly_IndexHTMLisDirectory`), and those of
 * internal helpers (`TestGetPathParamsQuery`, and `TestMaybeEscapePattern`
 * beyond the upper case of escapes).
 */
import { describe, expect, it } from "vitest";
import { isAllowedByRobotsTxt, parseRobotsTxt } from "./index.js";

/** An agent, a URL or path, and whether it is allowed. */
type CheckType = [userAgent: string, url: string, isAllowed: boolean];

/** A test of the suite: its robots.txt and what is asked of it. */
type CaseType = [name: string, robotsTxt: string, checks: CheckType[]];

const site = "http://foo.bar";

/** Checks of one agent and many paths with the same answer. */
function ask(isAllowed: boolean, ...paths: string[]): CheckType[] {
    return paths.map((path) => ["FooBot", `${site}${path}`, isAllowed]);
}

/** A group for FooBot with the given rules. */
function fooBot(...rules: string[]): string {
    return ["user-agent: FooBot", ...rules, ""].join("\n");
}

const groups = [
    "allow: /foo/bar/",
    "",
    "user-agent: FooBot",
    "disallow: /",
    "allow: /x/",
    "user-agent: BarBot",
    "disallow: /",
    "allow: /y/",
    "",
    "",
    "allow: /w/",
    "user-agent: BazBot",
    "",
    "user-agent: FooBot",
    "allow: /z/",
    "disallow: /",
    "",
].join("\n");

/** The checks of the case sensitivity of agent names, for one spelling. */
const agentCase: CheckType[] = ["Foo", "foo"].flatMap(
    (userAgent): CheckType[] => [
        [userAgent, `${site}/x/y`, true],
        [userAgent, `${site}/a/b`, false],
    ],
);

const fishRules = ["/fish", "/fish*"].map((rule): CaseType => [
    `documentation: ${rule}`,
    fooBot("disallow: /", `allow: ${rule}`),
    [
        ...ask(false, "/bar", "/Fish.asp", "/catfish", "/?id=fish"),
        ...ask(
            true,
            "/fish",
            "/fish.html",
            "/fish/salmon.html",
            "/fishheads",
            "/fishheads/yummy.html",
            "/fish.html?id=anything",
        ),
    ],
]);

const cases: CaseType[] = [
    // Differs: an empty agent throws, and an empty URL is never allowed.
    ["system test", "", [["FooBot", "", false]]],
    [
        "system test",
        "user-agent: FooBot\ndisallow: /\n",
        [["FooBot", "", false]],
    ],
    ["line syntax", "user-agent: FooBot\ndisallow: /\n", ask(false, "/x/y")],
    ["unknown fields", "foo: FooBot\nbar: /\n", ask(true, "/x/y")],
    [
        "groups",
        groups,
        [
            ["FooBot", `${site}/x/b`, true],
            ["FooBot", `${site}/z/d`, true],
            ["FooBot", `${site}/y/c`, false],
            ["BarBot", `${site}/y/c`, true],
            ["BarBot", `${site}/w/a`, true],
            ["BarBot", `${site}/z/d`, false],
            ["BazBot", `${site}/z/d`, true],
            ["FooBot", `${site}/foo/bar/`, false],
            ["BarBot", `${site}/foo/bar/`, false],
            ["BazBot", `${site}/foo/bar/`, false],
        ],
    ],
    [
        "a sitemap line does not close a group",
        "User-agent: BarBot\nSitemap: https://foo.bar/sitemap\nUser-agent: *\nDisallow: /\n",
        [
            ["FooBot", `${site}/`, false],
            ["BarBot", `${site}/`, false],
        ],
    ],
    [
        "an unknown line does not close a group",
        "User-agent: FooBot\nInvalid-Unknown-Line: unknown\nUser-agent: *\nDisallow: /\n",
        [
            ["FooBot", `${site}/`, false],
            ["BarBot", `${site}/`, false],
        ],
    ],
    ...[
        "USER-AGENT: FooBot\nALLOW: /x/\nDISALLOW: /\n",
        "user-agent: FooBot\nallow: /x/\ndisallow: /\n",
        "uSeR-aGeNt: FooBot\nAlLoW: /x/\ndIsAlLoW: /\n",
    ].map((text): CaseType => [
        "field names ignore case",
        text,
        [...ask(true, "/x/y"), ...ask(false, "/a/b")],
    ]),
    ...["FOO BAR", "foo bar", "FoO bAr"].map((name): CaseType => [
        "agent names ignore case",
        `User-Agent: ${name}\nAllow: /x/\nDisallow: /\n`,
        agentCase,
    ]),
    [
        // Differs: the agent "Foo Bar" throws, as the next test shows.
        "an agent line is read up to the first space",
        "User-Agent: *\nDisallow: /\nUser-Agent: Foo Bar\nAllow: /x/\nDisallow: /\n",
        [["Foo", `${site}/x/y`, true]],
    ],
    ["global groups: empty file", "", ask(true, "/x/y")],
    [
        "global groups",
        "user-agent: *\nallow: /\nuser-agent: FooBot\ndisallow: /\n",
        [
            ["FooBot", `${site}/x/y`, false],
            ["BarBot", `${site}/x/y`, true],
        ],
    ],
    [
        "global groups: none",
        "user-agent: FooBot\nallow: /\nuser-agent: BarBot\ndisallow: /\nuser-agent: BazBot\ndisallow: /\n",
        [["QuxBot", `${site}/x/y`, true]],
    ],
    ["rules are case sensitive", fooBot("disallow: /x/"), ask(false, "/x/y")],
    ["rules are case sensitive", fooBot("disallow: /X/"), ask(true, "/x/y")],
    [
        "longest match",
        fooBot("disallow: /x/page.html", "allow: /x/"),
        ask(false, "/x/page.html"),
    ],
    [
        "longest match",
        fooBot("allow: /x/page.html", "disallow: /x/"),
        [...ask(true, "/x/page.html"), ...ask(false, "/x/")],
    ],
    ["empty rules", fooBot("disallow: ", "allow: "), ask(true, "/x/page.html")],
    ["a tie", fooBot("disallow: /", "allow: /"), ask(true, "/x/page.html")],
    [
        "longest match",
        fooBot("disallow: /x", "allow: /x/"),
        [...ask(false, "/x"), ...ask(true, "/x/")],
    ],
    [
        "a tie",
        fooBot("disallow: /x/page.html", "allow: /x/page.html"),
        ask(true, "/x/page.html"),
    ],
    [
        "longest match with a wildcard",
        fooBot("allow: /page", "disallow: /*.html"),
        [...ask(false, "/page.html"), ...ask(true, "/page")],
    ],
    [
        "longest match with a wildcard",
        fooBot("allow: /x/page.", "disallow: /*.html"),
        [...ask(true, "/x/page.html"), ...ask(false, "/x/y.html")],
    ],
    [
        "the group of the agent alone applies",
        "User-agent: *\nDisallow: /x/\nUser-agent: FooBot\nDisallow: /y/\n",
        [...ask(true, "/x/page"), ...ask(false, "/y/page")],
    ],
    [
        "reserved characters in a query",
        "User-agent: FooBot\nDisallow: /\nAllow: /foo/bar?qux=taz&baz=http://foo.bar?tar&par\n",
        ask(true, "/foo/bar?qux=taz&baz=http://foo.bar?tar&par"),
    ],
    // Differs in the three encoding cases: the URL is normalised too (RFC 9309).
    [
        "a three byte character",
        "User-agent: FooBot\nDisallow: /\nAllow: /foo/bar/ツ\n",
        ask(true, "/foo/bar/%E3%83%84", "/foo/bar/ツ"),
    ],
    [
        "an escaped three byte character",
        "User-agent: FooBot\nDisallow: /\nAllow: /foo/bar/%E3%83%84\n",
        ask(true, "/foo/bar/%E3%83%84", "/foo/bar/ツ"),
    ],
    [
        "escaped unreserved characters",
        "User-agent: FooBot\nDisallow: /\nAllow: /foo/bar/%62%61%7A\n",
        ask(true, "/foo/bar/baz", "/foo/bar/%62%61%7A"),
    ],
    [
        "a wildcard",
        fooBot("Disallow: /foo/bar/quz", "Allow: /foo/*/qux"),
        [
            ...ask(false, "/foo/bar/quz"),
            ...ask(true, "/foo/quz", "/foo//quz", "/foo/bax/quz"),
        ],
    ],
    [
        "an end anchor",
        fooBot("Disallow: /foo/bar$", "Allow: /foo/bar/qux"),
        [
            ...ask(false, "/foo/bar"),
            ...ask(true, "/foo/bar/qux", "/foo/bar/", "/foo/bar/baz"),
        ],
    ],
    [
        "comments",
        fooBot("# Disallow: /", "Disallow: /foo/quz#qux", "Allow: /"),
        [...ask(true, "/foo/bar"), ...ask(false, "/foo/quz")],
    ],
    [
        "documentation: allow /fish",
        fooBot("disallow: /", "allow: /fish"),
        ask(false, "/bar"),
    ],
    ...fishRules,
    [
        "documentation: /fish/",
        fooBot("disallow: /", "allow: /fish/"),
        [
            ...ask(false, "/bar", "/fish", "/fish.html", "/Fish/Salmon.html"),
            ...ask(
                true,
                "/fish/",
                "/fish/salmon",
                "/fish/?salmon",
                "/fish/salmon.html",
                "/fish/?id=anything",
            ),
        ],
    ],
    [
        "documentation: /*.php",
        fooBot("disallow: /", "allow: /*.php"),
        [
            ...ask(false, "/bar", "/php/", "/index?php", "/windows.PHP"),
            ...ask(
                true,
                "/filename.php",
                "/folder/filename.php",
                "/folder/filename.php?parameters",
                "//folder/any.php.file.html",
                "/filename.php/",
                "/index?f=filename.php/",
            ),
        ],
    ],
    [
        "documentation: /*.php$",
        fooBot("disallow: /", "allow: /*.php$"),
        [
            ...ask(
                false,
                "/bar",
                "/filename.php?parameters",
                "/filename.php/",
                "/filename.php5",
                "/php/",
                "/filename?php",
                "/aaaphpaaa",
                "//windows.PHP",
            ),
            ...ask(true, "/filename.php", "/folder/filename.php"),
        ],
    ],
    [
        "documentation: /fish*.php",
        fooBot("disallow: /", "allow: /fish*.php"),
        [
            ...ask(false, "/bar", "/Fish.PHP"),
            ...ask(true, "/fish.php", "/fishheads/catfish.php?parameters"),
        ],
    ],
    ["precedence", fooBot("allow: /p", "disallow: /"), ask(true, "/page")],
    [
        "precedence",
        fooBot("allow: /folder", "disallow: /folder"),
        ask(true, "/folder/page"),
    ],
    [
        "precedence",
        fooBot("allow: /page", "disallow: /*.htm"),
        ask(false, "/page.htm"),
    ],
    [
        "precedence",
        fooBot("allow: /$", "disallow: /"),
        [...ask(true, "/"), ...ask(false, "/page.html")],
    ],
    [
        "upper case escapes",
        fooBot("disallow: /%aa"),
        ask(false, "/%AA", "/%aa"),
    ],
];

describe("Google's robots.txt tests", () => {
    it.each(cases)("%s: %j", (_name, text, checks) => {
        const robotsTxt = parseRobotsTxt(text);
        const answers = checks.map(([userAgent, url]): CheckType => [
            userAgent,
            url,
            isAllowedByRobotsTxt({ robotsTxt, url, userAgent }),
        ]);

        expect(answers).toEqual(checks);
    });

    it.each(["", "ツ", "Foobot*", " Foobot ", "Foobot/2.1", "Foobot Bar"])(
        "refuses the agent %j",
        (userAgent) => {
            expect(() =>
                isAllowedByRobotsTxt({
                    robotsTxt: parseRobotsTxt(""),
                    url: "/",
                    userAgent,
                }),
            ).toThrow(RangeError);
        },
    );

    it.each(["\n", "\r\n", "\r"])("reads lines that end in %j", (end) => {
        const text = [
            "User-Agent: foo",
            "Allow: /some/path",
            "User-Agent: bar",
            "",
            "",
            "Disallow: /",
        ].join(end);

        for (const source of [text, `${text}${end}`, `\uFEFF${text}`]) {
            expect(parseRobotsTxt(source).groups).toEqual([
                {
                    userAgents: ["foo"],
                    rules: [{ type: "allow", path: "/some/path" }],
                },
                {
                    userAgents: ["bar"],
                    rules: [{ type: "disallow", path: "/" }],
                },
            ]);
        }
    });

    it("reads a sitemap line from anywhere in the file", () => {
        const sitemap = "Sitemap: http://foo.bar/sitemap.xml\n";
        const rest =
            "User-Agent: foo\nAllow: /some/path\nUser-Agent: bar\n\n\n";

        for (const text of [rest + sitemap, sitemap + rest]) {
            expect(parseRobotsTxt(text).sitemaps).toEqual([
                "http://foo.bar/sitemap.xml",
            ]);
        }
    });
});

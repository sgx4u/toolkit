import { describe, expect, it } from "vitest";
import { parsePublicUrl } from "../node.js";

/*
 * `webPlatformHosts` holds every entry of WPT url/resources/urltestdata.json
 * (https://github.com/web-platform-tests/wpt) whose http or https URL has a
 * host that is an IP address that is not public: the input, its base and the
 * host. Copyright web-platform-tests contributors, under the BSD-3-Clause
 * licence:
 *
 * Copyright © web-platform-tests contributors
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice,
 * this list of conditions and the following disclaimer. 2. Redistributions in
 * binary form must reproduce the above copyright notice, this list of
 * conditions and the following disclaimer in the documentation and/or other
 * materials provided with the distribution. 3. Neither the name of the
 * copyright holder nor the names of its contributors may be used to endorse
 * or promote products derived from this software without specific prior
 * written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
 * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
 * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
 * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
 * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
 * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 *
 * `filteringAgentUrls` holds the addresses of the tests of
 * request-filtering-agent (https://github.com/azu/request-filtering-agent),
 * under its licence:
 *
 * Copyright (c) 2019 azu
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

const webPlatformHosts: [string, string | null, string][] = [
    ["http://[2001::1]", "http://example.org/foo/bar", "[2001::1]"],
    ["http://[::127.0.0.1]", "http://example.org/foo/bar", "[::7f00:1]"],
    ["http://[2001::1]:80", "http://example.org/foo/bar", "[2001::1]"],
    ["http://192.0x00A80001", null, "192.168.0.1"],
    [
        "http://%30%78%63%30%2e%30%32%35%30.01",
        "http://other.com/",
        "192.168.0.1",
    ],
    [
        "http://%30%78%63%30%2e%30%32%35%30.01%2e",
        "http://other.com/",
        "192.168.0.1",
    ],
    ["http://０Ｘｃ０．０２５０．０１", "http://other.com/", "192.168.0.1"],
    ["http://127.0.0.1:10100/relative_import.html", null, "127.0.0.1"],
    ["http://192.168.257", "http://other.com/", "192.168.1.1"],
    ["http://192.168.257.", "http://other.com/", "192.168.1.1"],
    ["http://256", "http://other.com/", "0.0.1.0"],
    ["http://4294967295", "http://other.com/", "255.255.255.255"],
    ["http://0xffffffff", "http://other.com/", "255.255.255.255"],
    ["https://0x.0x.0", null, "0.0.0.0"],
    ["https://0x.0x.0x.0x", null, "0.0.0.0"],
    ["https://00.00.00.00", null, "0.0.0.0"],
    [
        "https://0000000000000000000000000000000000000000177.0.0.1",
        null,
        "127.0.0.1",
    ],
    ["http://0300.0250.00.01", null, "192.168.0.1"],
    ["http://0xC0.0Xa8.0x0.0x1", null, "192.168.0.1"],
    ["http://030052000001", null, "192.168.0.1"],
    ["http://0xc0.052000001", null, "192.168.0.1"],
    ["http://0.0xFFFFFF", null, "0.255.255.255"],
    ["http://0.0.0xFFFF", null, "0.0.255.255"],
    ["http://0.0xFF.0.0", null, "0.255.0.0"],
    ["http://0.0.0xFF.0", null, "0.0.255.0"],
    ["http://[1:0::]", "http://example.net/", "[1::]"],
    ["http://[::]", null, "[::]"],
    ["http://[000:01:02:003:004:5:6:007]", null, "[0:1:2:3:4:5:6:7]"],
    ["http://[A:b:c:DE:fF:0:1:aC]", null, "[a:b:c:de:ff:0:1:ac]"],
    ["http://[1:0:0:2::3:0]", null, "[1::2:0:0:3:0]"],
    ["http://[1:2:3:4:5:6::8]", null, "[1:2:3:4:5:6:0:8]"],
    ["http://[0:0::0:0:8]", null, "[::8]"],
    ["http://[2001::192.168.0.1]", null, "[2001::c0a8:1]"],
    ["http://[0:1:0:1:0:1:0:1]", null, "[0:1:0:1:0:1:0:1]"],
    ["http://[1:0:1:0:1:0:1:0]", null, "[1:0:1:0:1:0:1:0]"],
];

const filteringAgentUrls = [
    "http://127.0.0.1",
    "http://A.com@127.0.0.1",
    "http://169.254.169.254/latest/user-data",
    "http://169.254.169.254/computeMetadata/v1/",
    "http://0.0.0.0",
    "http://[::]",
    "http://[::1]",
    "http://[0:0:0:0:0:0:0:1]",
    "http://[0:0:0:0:0:ffff:127.0.0.1]",
    "http://[::ffff:127.0.0.1]",
    "http://[::ffff:7f00:1]",
    "http://[::127.0.0.1]",
    "http://[::7f00:1]",
    "http://[::169.254.169.254]",
    "http://[::192.168.0.1]",
    "http://[64:ff9b:1::127.0.0.1]",
    "http://[fec0::1]",
    "http://[5f00::1]",
    "http://[fd00::1]",
    "http://127.0.1",
    "http://127.1",
    "http://0177.00.01",
    "http://0177.01",
    "http://017700000001",
    "http://0x7f.0x0.0x0.0x1",
    "http://0x7f.0x0.0x1",
    "http://0x7f.0x1",
    "http://0x7f000001",
];

describe("parsePublicUrl", () => {
    it("returns the URL", () => {
        const result = parsePublicUrl({ url: "HTTPS://Example.COM:443/a?b#c" });

        expect(result).toEqual({
            success: true,
            url: new URL("https://example.com/a?b#c"),
        });
    });

    it.each([
        "http://example.com/",
        "http://localhost/",
        "https://8.8.8.8/",
        "https://[2606:4700:4700::1111]/",
        "https://bücher.example/",
        "http://[::8.8.8.8]/",
    ])("accepts %s", (url) => {
        expect(parsePublicUrl({ url }).success).toBe(true);
    });

    it.each([
        ["", "invalid-url"],
        ["example.com", "invalid-url"],
        ["//example.com/", "invalid-url"],
        ["http://256.256.256.256/", "invalid-url"],
        ["ftp://example.com/", "scheme"],
        ["data:text/plain,a", "scheme"],
        ["localhost:80", "scheme"],
        ["http://user@example.com/", "credentials"],
        ["http://:pass@example.com/", "credentials"],
        ["http://example.com:22/", "port"],
        ["http://2130706433/", "private-address"],
        ["http://0x7f.1/", "private-address"],
        ["http://127.0.0.1./", "private-address"],
        ["http://168.63.129.16/", "private-address"],
        ["http://[2002:a83f:8110::]/", "private-address"],
    ])("refuses %j with %s", (url, reason) => {
        expect(parsePublicUrl({ url })).toEqual({ success: false, reason });
    });

    it("reads the port of the scheme and takes other ports", () => {
        const allowedPorts = [443, 8443];

        expect(
            parsePublicUrl({ url: "https://a.test/", allowedPorts }).success,
        ).toBe(true);
        expect(
            parsePublicUrl({ url: "https://a.test:8443/", allowedPorts })
                .success,
        ).toBe(true);
        expect(parsePublicUrl({ url: "http://a.test/", allowedPorts })).toEqual(
            {
                success: false,
                reason: "port",
            },
        );
    });

    it("throws for a port that does not exist", () => {
        expect(() =>
            parsePublicUrl({ url: "http://a.test/", allowedPorts: [70_000] }),
        ).toThrow(
            new RangeError(
                "parsePublicUrl: allowedPorts must be ports from 1 to 65535, received 70000",
            ),
        );
    });

    it.each(webPlatformHosts)(
        "refuses the WPT case %j",
        (input, base, host) => {
            const { href, hostname } = new URL(input, base ?? undefined);

            expect(hostname).toBe(host);
            expect(
                parsePublicUrl({ url: href, allowedPorts: [80, 443, 10_100] }),
            ).toEqual({
                success: false,
                reason: "private-address",
            });
        },
    );

    it.each(filteringAgentUrls)("refuses %s", (url) => {
        expect(parsePublicUrl({ url }).success).toBe(false);
    });
});

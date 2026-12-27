import { describe, expect, it } from "vitest";
import { withProtocol } from "./with-protocol.js";

describe("withProtocol", () => {
    it.each([
        ["example.com", "https://example.com"],
        ["  example.com/a?b=1 ", "https://example.com/a?b=1"],
        ["localhost", "https://localhost"],
        ["localhost:3000", "https://localhost:3000"],
        ["example.com:8080/a", "https://example.com:8080/a"],
        ["[::1]:3000", "https://[::1]:3000"],
        ["//a.com/x", "https://a.com/x"],
        ["http://a.com", "http://a.com"],
        ["HTTPS://A.com", "HTTPS://A.com"],
        ["mailto:a@b.com", "mailto:a@b.com"],
        ["tel:5551234", "tel:5551234"],
        ["sip:1001", "sip:1001"],
        ["/docs", "/docs"],
        ["./docs", "./docs"],
        ["?q=1", "?q=1"],
        ["#top", "#top"],
        ["", ""],
    ])("completes %j", (url, expected) => {
        expect(withProtocol(url)).toBe(expected);
    });

    it("takes another scheme, with or without the colon", () => {
        expect(withProtocol({ url: "a.com", protocol: "http" })).toBe(
            "http://a.com",
        );
        expect(withProtocol({ url: "//a.com", protocol: "wss:" })).toBe(
            "wss://a.com",
        );
    });

    it.each(["", "ht tp", "http://", "1x"])(
        "refuses the protocol %j",
        (protocol) => {
            expect(() => withProtocol({ url: "a.com", protocol })).toThrow(
                RangeError,
            );
        },
    );
});

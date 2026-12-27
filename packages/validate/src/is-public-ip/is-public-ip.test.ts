import { describe, expect, it } from "vitest";
import { isPublicIp } from "./is-public-ip.js";

describe("isPublicIp", () => {
    it("accepts globally reachable addresses", () => {
        expect(isPublicIp("8.8.8.8")).toBe(true);
        expect(isPublicIp("1.1.1.1")).toBe(true);
        expect(isPublicIp("192.0.0.9")).toBe(true);
        expect(isPublicIp("2001:4860:4860::8888")).toBe(true);
        expect(isPublicIp("2001:1::1")).toBe(true);
    });

    it("rejects special-purpose IPv4 addresses", () => {
        expect(isPublicIp("0.0.0.0")).toBe(false);
        expect(isPublicIp("10.0.0.1")).toBe(false);
        expect(isPublicIp("100.64.0.1")).toBe(false);
        expect(isPublicIp("127.0.0.1")).toBe(false);
        expect(isPublicIp("169.254.169.254")).toBe(false);
        expect(isPublicIp("172.16.0.1")).toBe(false);
        expect(isPublicIp("192.168.1.1")).toBe(false);
        expect(isPublicIp("192.0.2.1")).toBe(false);
        expect(isPublicIp("198.51.100.1")).toBe(false);
        expect(isPublicIp("203.0.113.1")).toBe(false);
        expect(isPublicIp("198.18.0.1")).toBe(false);
        expect(isPublicIp("224.0.0.1")).toBe(false);
        expect(isPublicIp("240.0.0.1")).toBe(false);
        expect(isPublicIp("255.255.255.255")).toBe(false);
        expect(isPublicIp("192.0.0.1")).toBe(false);
    });

    it("rejects special-purpose IPv6 addresses", () => {
        expect(isPublicIp("::")).toBe(false);
        expect(isPublicIp("::1")).toBe(false);
        expect(isPublicIp("fc00::1")).toBe(false);
        expect(isPublicIp("fd12:3456:789a::1")).toBe(false);
        expect(isPublicIp("fe80::1")).toBe(false);
        expect(isPublicIp("ff02::1")).toBe(false);
        expect(isPublicIp("2001:db8::1")).toBe(false);
        expect(isPublicIp("3fff::1")).toBe(false);
        expect(isPublicIp("2001:2::1")).toBe(false);
        expect(isPublicIp("100::1")).toBe(false);
    });

    it("looks inside mapped, compatible, NAT64 and 6to4 addresses", () => {
        expect(isPublicIp("::ffff:8.8.8.8")).toBe(true);
        expect(isPublicIp("::ffff:0808:0808")).toBe(true);
        expect(isPublicIp("::ffff:127.0.0.1")).toBe(false);
        expect(isPublicIp("::ffff:7f00:1")).toBe(false);
        expect(isPublicIp("::8.8.8.8")).toBe(true);
        expect(isPublicIp("::127.0.0.1")).toBe(false);
        expect(isPublicIp("64:ff9b::8.8.8.8")).toBe(true);
        expect(isPublicIp("64:ff9b::169.254.169.254")).toBe(false);
        expect(isPublicIp("2002:0808:0808::1")).toBe(true);
        expect(isPublicIp("2002:c0a8:0001::1")).toBe(false);
    });

    it("knows the edges of the blocks", () => {
        for (const text of [
            "9.255.255.255",
            "11.0.0.0",
            "100.63.255.255",
            "100.128.0.0",
            "172.15.255.255",
            "172.32.0.0",
            "192.0.1.0",
            "192.0.0.10",
            "198.17.255.255",
            "198.20.0.0",
            "223.255.255.255",
            "2000::",
            "2001:1::3",
            "2001:3::1",
            "2001:4:112::1",
            "2001:2f:ffff::",
            "2001:3f:ffff::",
            "2001:200::",
            "2001:db9::",
            "3ffe::1",
            "3fff:1000::",
        ]) {
            expect(isPublicIp(text), text).toBe(true);
        }

        for (const text of [
            "10.255.255.255",
            "100.127.255.255",
            "172.31.255.255",
            "192.0.0.8",
            "192.0.0.11",
            "198.19.255.255",
            "239.255.255.255",
            "1fff:ffff::",
            "2001::1",
            "2001:1::4",
            "2001:4:113::",
            "2001:1ff:ffff::",
            "3fff:fff:ffff::",
            "4000::",
            "8000::",
            "64:ff9b:1::808:808",
        ]) {
            expect(isPublicIp(text), text).toBe(false);
        }
    });

    it("rejects a dotted IPv4 part in front of ::", () => {
        expect(isPublicIp("36.0.1.1::")).toBe(false);
        expect(isPublicIp("1:36.0.1.1::1")).toBe(false);
    });

    it("rejects hostnames, zone ids and odd IPv4 forms", () => {
        expect(isPublicIp("example.com")).toBe(false);
        expect(isPublicIp("fe80::1%eth0")).toBe(false);
        expect(isPublicIp("0177.0.0.1")).toBe(false);
        expect(isPublicIp("2130706433")).toBe(false);
        expect(isPublicIp("127.1")).toBe(false);
        expect(isPublicIp("")).toBe(false);
        expect(isPublicIp(" 8.8.8.8")).toBe(false);
    });
});

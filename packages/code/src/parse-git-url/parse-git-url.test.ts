import { describe, expect, it } from "vitest";
import { parseGitUrl } from "./parse-git-url.js";

describe("parseGitUrl", () => {
    it("drops a # part of a URL with a scheme and keeps it in the scp form", () => {
        expect(parseGitUrl("https://a.com/o/r.git#v1")?.path).toBe("o/r");
        expect(parseGitUrl("git@a.com:o/r#v1")?.path).toBe("o/r#v1");
    });

    it("reads the scp form", () => {
        expect(parseGitUrl("git@github.com:sgx4u/toolkit.git")).toStrictEqual({
            protocol: "ssh",
            host: "github.com",
            port: undefined,
            user: "git",
            owner: "sgx4u",
            name: "toolkit",
            path: "sgx4u/toolkit",
        });
    });

    it.each([
        ["https://github.com/a/b", "https"],
        ["http://github.com/a/b.git", "http"],
        ["ssh://git@github.com/a/b.git", "ssh"],
        ["git://github.com/a/b.git", "git"],
        ["git+https://github.com/a/b.git#v1.0.0", "https"],
        ["git+http://github.com/a/b?x=1", "http"],
        ["git+ssh://git@github.com/a/b.git/", "ssh"],
        ["  HTTPS://GitHub.com/a/b  ", "https"],
        ["github.com:a/b", "ssh"],
    ])("reads %j", (url, protocol) => {
        expect(parseGitUrl(url)).toMatchObject({
            protocol,
            host: "github.com",
            owner: "a",
            name: "b",
            path: "a/b",
        });
    });

    it("keeps nested groups in the owner", () => {
        expect(
            parseGitUrl("https://gitlab.com/group/subgroup/app.git"),
        ).toMatchObject({ owner: "group/subgroup", name: "app" });
    });

    it("reads a port, and never returns a password", () => {
        expect(parseGitUrl("ssh://git@Example.com:2222/a/b")).toMatchObject({
            host: "example.com",
            port: 2222,
        });
        const parsed = parseGitUrl("https://ci:secret@example.com:443/a/b");
        expect(parsed).toMatchObject({ user: "ci", port: undefined });
        expect(JSON.stringify(parsed)).not.toContain("secret");
    });

    it.each([
        "git+https://github.com:443/a/b",
        "git+http://github.com:80/a/b",
        "http://github.com:80/a/b",
    ])("leaves out the default port of %j", (url) => {
        expect(parseGitUrl(url)?.port).toBeUndefined();
    });

    it.each([
        "https://bücher.de/a/b",
        "ssh://git@bücher.de/a/b",
        "git://BÜCHER.de/a/b",
        "git+https://bücher.de/a/b",
        "git@Bücher.de:a/b",
    ])("gives the xn-- form of the host of %j", (url) => {
        expect(parseGitUrl(url)?.host).toBe("xn--bcher-kva.de");
    });

    it("reads a repository with no owner", () => {
        expect(parseGitUrl("git@host.example:tools.git")).toMatchObject({
            owner: undefined,
            name: "tools",
            path: "tools",
        });
    });

    it("reads an IPv6 host and an ssh alias with a user", () => {
        expect(parseGitUrl("git@[::1]:a/b")?.host).toBe("[::1]");
        expect(parseGitUrl("git@work:a/b")?.host).toBe("work");
    });

    it.each([
        "git+ssh://git@github.com:a/b.git",
        "GIT+SSH://git@github.com:a/b.git/",
        "git+ssh://git@github.com:a/b.git#v1.0.0",
        "git+ssh://git@github.com:a/b?x=1",
    ])("reads the scp form after git+ssh in %j", (url) => {
        expect(parseGitUrl(url)).toStrictEqual({
            protocol: "ssh",
            host: "github.com",
            port: undefined,
            user: "git",
            owner: "a",
            name: "b",
            path: "a/b",
        });
    });

    it("reads digits after the host of a git+ssh URL as a port", () => {
        expect(parseGitUrl("git+ssh://git@host.example:22/a/b")?.port).toBe(22);
        expect(parseGitUrl("git+ssh://git@host.example:1a/b")?.owner).toBe(
            "1a",
        );
    });

    it("drops a .git folder at the end", () => {
        expect(parseGitUrl("git@host.example:a/b/.git")?.path).toBe("a/b");
        expect(parseGitUrl("git@host.example:.git")).toBeUndefined();
    });

    it.each([
        "",
        "toolkit",
        "sgx4u/toolkit",
        "../toolkit",
        "./a:b",
        "/srv/repositories/a.git",
        "C:\\code\\toolkit",
        "C:/code/toolkit",
        "file:///srv/a.git",
        "ftp://example.com/a/b",
        "github:sgx4u/toolkit",
        "workspace:*",
        "npm:@scope/name@1",
        "name.example:secret@example.com/a",
        "git@github.com:",
        "https://github.com/",
        "https://github.com/.git",
        "ssh:///a/b",
        "https:///a/b",
        "http:///a/b",
        "https://\\a/b",
        "ssh://a%20b/c/d",
        "git@host.example:a/..",
        "git@host.example:../b",
        "git@host.example:a/./b",
        "https://host.example/a/...git",
        "https://host.example/a/..git",
        "ssh://host.example/a\\..\\b",
        "http://[bad",
        "ssh://git@host.example/a/b\\c",
        "git@host.example:a/C:",
        "https://host.example/a:b/c",
        "git@host.example:a/.. .git",
        "git@host.example:a/...",
        "git@host.example:a./b",
        "git@host.example:a /b",
        "git@host.example:a/b .git",
        "git@host.example:a/.git.git",
        "git@host.example:a/.GIT",
        "git@host.example:a/b\nrm",
        "git@host.example:a/b\u0000",
        "git@-oProxyCommand=calc:a/b",
        "ssh://git@-host.example/a/b",
        "ssh://git@%2Dhost.example/a/b",
        "ssh://-oProxyCommand=calc@host.example/a/b",
        "-l@host.example:a/b",
        "git+ssh://git@-host.example:a/b",
        "git+ssh://git@host.example:a/..",
        "git+ssh://user:secret@host.example:a/b",
    ])("gives undefined for %j", (url) => {
        expect(parseGitUrl(url)).toBeUndefined();
    });

    it.each([
        ["git+ssh://git@[::1]:22/a/b.git", "[::1]", "a/b"],
        ["git+ssh://git@[2001:db8::1]:2222/a/b.git", "[2001:db8::1]", "a/b"],
        ["git+ssh://git@[2001:db8::1]/a/b.git", "[2001:db8::1]", "a/b"],
        ["git+ssh://git@[::1]:a/b.git", "[::1]", "a/b"],
    ])("reads the IPv6 host of %s", (url, host, path) => {
        expect(parseGitUrl(url)).toMatchObject({ host, path });
    });

    it("reads the port after an IPv6 host", () => {
        expect(parseGitUrl("git+ssh://git@[::1]:2222/a/b")?.port).toBe(2222);
    });

    it.each([
        "git@..:a/b",
        "ssh://git@../a/b",
        "https://../a/b",
        "https://./a/b",
    ])("gives undefined for the host of only dots in %s", (url) => {
        expect(parseGitUrl(url)).toBeUndefined();
    });
});

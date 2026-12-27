// eslint-disable-next-line no-restricted-imports -- objects of another realm, as a test runner makes them
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { signAwsRequest } from "./sign-aws-request.js";

const scope = {
    accessKeyId: "AKIAIOSFODNN7EXAMPLE",
    secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    region: "us-east-1",
    now: Date.UTC(2013, 4, 24),
};
const host = "https://examplebucket.s3.amazonaws.com";
const s3 = { ...scope, service: "s3" };

/** The signature of a signed request. */
function signatureOf(request: { headers: Record<string, string> }): string {
    return request.headers.authorization!.split("Signature=")[1]!;
}

describe("signAwsRequest", () => {
    // The four header examples of the Amazon S3 documentation.
    it("signs a GET with a header", async () => {
        await expect(
            signAwsRequest({
                ...s3,
                url: `${host}/test.txt`,
                headers: { Range: "bytes=0-9" },
            }),
        ).resolves.toEqual({
            method: "GET",
            url: `${host}/test.txt`,
            headers: {
                range: "bytes=0-9",
                "x-amz-date": "20130524T000000Z",
                "x-amz-content-sha256":
                    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
                authorization:
                    "AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41",
            },
        });
    });

    it("signs a PUT with a body and encodes its path", async () => {
        const request = await signAwsRequest({
            ...s3,
            method: "put",
            url: `${host}/test$file.text`,
            headers: {
                Date: "Fri, 24 May 2013 00:00:00 GMT",
                "x-amz-storage-class": "REDUCED_REDUNDANCY",
            },
            body: "Welcome to Amazon S3.",
        });

        expect(request.method).toBe("PUT");
        expect(request.url).toBe(`${host}/test%24file.text`);
        expect(signatureOf(request)).toBe(
            "98ad721746da40c64f1a55b78f14c238d841ea1380cd77a1b5971af0ece108bd",
        );
    });

    it.each([
        [
            "?lifecycle",
            "?lifecycle=",
            "fea454ca298b7da1c68078a5d1bdbfbbe0d65c699e0f91ac7a200a0136783543",
        ],
        [
            "?prefix=J&max-keys=2",
            "?max-keys=2&prefix=J",
            "34b48302e7b5fa45bde8084f4b7868a86f0a534bc59db6670ed5711ef69dc6f7",
        ],
    ])("signs and returns the query of %s", async (query, sent, signature) => {
        const request = await signAwsRequest({ ...s3, url: `${host}${query}` });

        expect(request.url).toBe(`${host}/${sent}`);
        expect(signatureOf(request)).toBe(signature);
    });

    it("encodes a Bedrock model ARN or id once in the sent path", async () => {
        const request = await signAwsRequest({
            ...scope,
            service: "bedrock",
            method: "POST",
            url: "https://bedrock-runtime.us-east-1.amazonaws.com/model/anthropic.claude-v2:1/invoke",
            headers: { "content-type": "application/json" },
            body: "{}",
        });

        expect(request.url).toBe(
            "https://bedrock-runtime.us-east-1.amazonaws.com/model/anthropic.claude-v2%3A1/invoke",
        );
        expect(signatureOf(request)).toBe(
            "d98da542ee260ea364713faa4e01e3a4b6ae4701026c6458fbb1057505c0c948",
        );
        expect(request.headers).not.toHaveProperty("x-amz-content-sha256");
    });

    it.each([
        ["bedrock", "/model/arn%3Aaws%3Ax%2Fy/invoke"],
        ["execute-api", "/model//arn%3Aaws%3Ax%2Fy/invoke"],
    ])("keeps %%2F and // in the sent path of %s", async (service, path) => {
        const url = `https://a.example.com${path.replaceAll("%3A", ":")}`;

        const request = await signAwsRequest({ ...scope, service, url });

        expect(request.url).toBe(`https://a.example.com${path}`);
    });

    it("signs // as / for other services than S3", async () => {
        const sign = (path: string) =>
            signAwsRequest({
                ...scope,
                service: "execute-api",
                url: `https://a.example.com${path}`,
            }).then(signatureOf);

        await expect(sign("/a//b")).resolves.toBe(await sign("/a/b"));
    });

    it("keeps // in an S3 path and reads %2F as /", async () => {
        const request = await signAwsRequest({
            ...s3,
            url: `${host}/a//b%2Fc+d%20e%23%3F%25😀`,
        });

        expect(request.url).toBe(`${host}/a//b/c%2Bd%20e%23%3F%25%F0%9F%98%80`);
    });

    it("reads + in the query as a space and sorts by name then value", async () => {
        const request = await signAwsRequest({
            ...s3,
            url: `${host}/?b=x+y&a=2&&a=1&c==d#fragment`,
        });

        expect(request.url).toBe(`${host}/?a=1&a=2&b=x%20y&c=%3Dd`);
    });

    it("keeps a port in the host it signs, and drops a default one", async () => {
        const sign = (url: string) =>
            signAwsRequest({ ...s3, url }).then(signatureOf);

        const local = await signAwsRequest({
            ...s3,
            url: "http://localhost:9000/my-bucket/a.txt",
        });

        expect(local.url).toBe("http://localhost:9000/my-bucket/a.txt");
        expect(signatureOf(local)).not.toBe(
            await sign("http://localhost/my-bucket/a.txt"),
        );
        await expect(sign("https://a.example.com:443/")).resolves.toBe(
            await sign("https://a.example.com/"),
        );
    });

    it("signs a Cloudflare R2 request with the region auto", async () => {
        const request = await signAwsRequest({
            ...s3,
            region: "auto",
            url: "https://account.r2.cloudflarestorage.com/bucket/a.txt",
        });

        expect(request.headers.authorization).toContain(
            "/20130524/auto/s3/aws4_request",
        );
    });

    it("adds and signs a session token, and treats an empty one as none", async () => {
        const url = `${host}/test.txt`;

        const request = await signAwsRequest({
            ...s3,
            url,
            sessionToken: "token+/=",
        });
        const plain = await signAwsRequest({ ...s3, url, sessionToken: "" });

        expect(request.headers["x-amz-security-token"]).toBe("token+/=");
        expect(request.headers.authorization).toContain(
            "SignedHeaders=host;x-amz-content-sha256;x-amz-date;x-amz-security-token,",
        );
        expect(plain.headers).not.toHaveProperty("x-amz-security-token");
    });

    it("returns headers that change on the way without signing them", async () => {
        const request = await signAwsRequest({
            ...s3,
            url: `${host}/test.txt`,
            headers: {
                "Content-Length": "3",
                "User-Agent": "a",
                "X-Amzn-Trace-Id": "b",
                "X-Custom": "  a \t  b  ",
            },
        });

        expect(request.headers).toMatchObject({
            "content-length": "3",
            "user-agent": "a",
            "x-amzn-trace-id": "b",
            "x-custom": "  a \t  b  ",
        });
        expect(request.headers.authorization).toContain(
            "SignedHeaders=host;x-amz-content-sha256;x-amz-date;x-custom,",
        );
    });

    it.each([
        "accept-encoding",
        "connection",
        "expect",
        "keep-alive",
        "proxy-authenticate",
        "proxy-authorization",
        "te",
        "trailer",
        "transfer-encoding",
        "upgrade",
    ])("returns the header %s without signing it", async (name) => {
        const request = await signAwsRequest({
            ...s3,
            url: `${host}/test.txt`,
            headers: { [name]: "a" },
        });

        expect(request.headers[name]).toBe("a");
        expect(request.headers.authorization).toContain(
            "SignedHeaders=host;x-amz-content-sha256;x-amz-date,",
        );
    });

    it("signs a header value trimmed with single spaces", async () => {
        const sign = (value: string) =>
            signAwsRequest({
                ...s3,
                url: `${host}/a`,
                headers: { "x-custom": value },
            }).then(signatureOf);

        await expect(sign("  a \t  b  ")).resolves.toBe(await sign("a b"));
    });

    it("signs bytes as it signs the same text", async () => {
        const sign = (body: string | Uint8Array | ArrayBuffer) =>
            signAwsRequest({ ...s3, url: `${host}/a`, body }).then(signatureOf);
        const bytes = new TextEncoder().encode("é");

        await expect(sign(bytes)).resolves.toBe(await sign("é"));
        await expect(sign(bytes.buffer)).resolves.toBe(await sign("é"));
    });

    it.each(["new Uint8Array([97])", "new Uint8Array([97]).buffer"])(
        "signs bytes of another realm: %s",
        async (source) => {
            const sign = (body: string | Uint8Array | ArrayBuffer) =>
                signAwsRequest({ ...s3, url: `${host}/a`, body }).then(
                    signatureOf,
                );
            const bytes = runInNewContext(source) as Uint8Array | ArrayBuffer;

            await expect(sign(bytes)).resolves.toBe(await sign("a"));
        },
    );

    it.each(["UNSIGNED-PAYLOAD", "a".repeat(64)])(
        "signs a given bodyHash %s for any service",
        async (bodyHash) => {
            const request = await signAwsRequest({
                ...scope,
                service: "execute-api",
                url: "https://a.example.com/",
                method: "POST",
                bodyHash,
            });

            expect(request.headers["x-amz-content-sha256"]).toBe(bodyHash);
        },
    );

    it.each(["aoss", "s3-outposts", "s3-object-lambda"])(
        "adds the payload hash for %s",
        async (service) => {
            const request = await signAwsRequest({
                ...scope,
                service,
                url: "https://a.example.com/",
            });

            expect(request.headers).toHaveProperty("x-amz-content-sha256");
        },
    );

    it("keeps a header named __proto__", async () => {
        const request = await signAwsRequest({
            ...s3,
            url: `${host}/a`,
            headers: Object.fromEntries([["__proto__", "1"]]),
        });

        expect(Object.keys(request.headers)).toContain("__proto__");
    });

    it("signs at the current time by default, and takes a Date", async () => {
        const dated = await signAwsRequest({
            ...s3,
            now: new Date(Date.UTC(2020, 0, 2, 3, 4, 5, 999)),
            url: host,
        });
        const current = await signAwsRequest({
            accessKeyId: scope.accessKeyId,
            secretAccessKey: scope.secretAccessKey,
            region: "us-east-1",
            service: "s3",
            url: host,
        });

        expect(dated.headers["x-amz-date"]).toBe("20200102T030405Z");
        expect(current.headers["x-amz-date"]).toMatch(/^2\d{7}T\d{6}Z$/);
    });

    it.each([
        // What an environment variable that is not set gives.
        ["accessKeyId", { accessKeyId: undefined }],
        ["region", { region: undefined }],
        ["accessKeyId", { accessKeyId: "" }],
        ["accessKeyId", { accessKeyId: "AKIA/EXAMPLE" }],
        ["accessKeyId", { accessKeyId: "AKIA,EXAMPLE" }],
        ["accessKeyId", { accessKeyId: "AKIA EXAMPLE" }],
        ["secretAccessKey", { secretAccessKey: "" }],
        ["secretAccessKey", { secretAccessKey: "hidden-secret\n" }],
        ["secretAccessKey", { secretAccessKey: " hidden-secret" }],
        ["secretAccessKey", { secretAccessKey: undefined }],
        ["sessionToken", { sessionToken: "hidden-token\n" }],
        ["region", { region: "" }],
        ["region", { region: "us east" }],
        ["region", { region: "hidden-secret/" }],
        ["service", { service: "s3/" }],
        ["now", { now: -1 }],
        ["now", { now: Number.NaN }],
        ["now", { now: new Date("no") }],
        ["now", { now: Date.UTC(10_000, 0) }],
        ["url", { url: "/relative" }],
        ["url", { url: "ftp://a.example.com/" }],
        ["url", { url: "ws://a.example.com/" }],
        ["url", { url: "https://user:hidden-secret@a.example.com/" }],
        ["url", { url: "https://a.example.com/100%" }],
        ["url", { url: "https://a.example.com/%FF" }],
        ["url", { url: "https://a.example.com/?a=%E0%A4" }],
        ["url", { url: "https://a.example.com/\uD800" }],
        ["url", { url: "https://a.example.com/?X-Amz-Signature=1" }],
        ["url", { url: "https://a.example.com/?x-amz-date=1" }],
        ["url", { url: "https://a.example.com/a%2F..%2Fb" }],
        ["url", { url: "https://a.example.com/%2E%2Fb" }],
        ["method", { method: "GE T" }],
        ["headers", { headers: { "a b": "1" } }],
        ["headers", { headers: { A: "1", a: "2" } }],
        ["headers", { headers: { Host: "a.example.com" } }],
        ["headers", { headers: { Authorization: "hidden-token" } }],
        ["headers", { headers: { "x-amz-date": "1" } }],
        ["headers", { headers: { "X-Amz-Security-Token": "hidden-token" } }],
        ["headers", { headers: { "x-amz-content-sha256": "1" } }],
        ["headers.a", { headers: { a: "é" } }],
        ["headers.a", { headers: { a: "1\r\nb: 2" } }],
        ["bodyHash", { bodyHash: "abc" }],
        ["bodyHash", { bodyHash: "A".repeat(64) }],
        ["bodyHash", { bodyHash: "UNSIGNED-PAYLOAD", body: "a" }],
    ])("refuses a wrong %s: %j", async (name, wrong) => {
        const call = signAwsRequest({
            ...s3,
            url: `${host}/a`,
            sessionToken: "hidden-token",
            ...(wrong as object),
        });

        await expect(call).rejects.toBeInstanceOf(RangeError);
        await expect(call).rejects.toThrow(`signAwsRequest: ${name} must be `);
        await expect(call).rejects.not.toThrow(/hidden|wJalr|AKIA/);
    });
});

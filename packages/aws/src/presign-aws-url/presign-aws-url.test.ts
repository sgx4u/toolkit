import { describe, expect, it } from "vitest";
import { presignAwsUrl } from "./presign-aws-url.js";

const scope = {
    accessKeyId: "AKIAIOSFODNN7EXAMPLE",
    secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    region: "us-east-1",
    now: Date.UTC(2013, 4, 24),
};
const host = "https://examplebucket.s3.amazonaws.com";

describe("presignAwsUrl", () => {
    // The presigned URL example of the Amazon S3 documentation.
    it("writes the URL of the S3 documentation", async () => {
        await expect(
            presignAwsUrl({
                ...scope,
                expiresIn: 86_400,
                url: `${host}/test.txt`,
            }),
        ).resolves.toBe(
            `${host}/test.txt?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20130524T000000Z&X-Amz-Expires=86400&X-Amz-SignedHeaders=host&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404`,
        );
    });

    it("signs the headers of an upload", async () => {
        const url = await presignAwsUrl({
            ...scope,
            method: "PUT",
            expiresIn: 600,
            url: `${host}/a b.png`,
            headers: { "content-type": "image/png" },
        });

        expect(url).toContain(`${host}/a%20b.png?X-Amz-Algorithm=`);
        expect(url).toContain(
            "&X-Amz-Expires=600&X-Amz-SignedHeaders=content-type%3Bhost&X-Amz-Signature=f9c40ce9f36df1d52727a344a2cf12ce1c107a59243e8594888ff7df04a7ab65",
        );
    });

    it("lasts 900 seconds and signs content-length", async () => {
        const url = await presignAwsUrl({
            ...scope,
            url: `${host}/a`,
            headers: { "Content-Length": "3" },
        });

        expect(url).toContain("&X-Amz-Expires=900&");
        expect(url).toContain("&X-Amz-SignedHeaders=content-length%3Bhost&");
    });

    it("sorts the token and the given query with the signature last", async () => {
        const url = await presignAwsUrl({
            ...scope,
            sessionToken: "a+b/c=",
            url: `${host}/a?response-content-disposition=attachment%3B+filename%3Dx&Z=1#top`,
        });
        const names = [...new URL(url).searchParams.keys()];

        expect(names).toEqual([
            "X-Amz-Algorithm",
            "X-Amz-Credential",
            "X-Amz-Date",
            "X-Amz-Expires",
            "X-Amz-Security-Token",
            "X-Amz-SignedHeaders",
            "Z",
            "response-content-disposition",
            "X-Amz-Signature",
        ]);
        expect(url).toContain("X-Amz-Security-Token=a%2Bb%2Fc%3D&");
        expect(url).not.toContain("#");
    });

    it.each([1, 604_800])("accepts expiresIn %i", async (expiresIn) => {
        await expect(
            presignAwsUrl({ ...scope, url: `${host}/a`, expiresIn }),
        ).resolves.toContain(`&X-Amz-Expires=${expiresIn}&`);
    });

    it("presigns a WebSocket URL of another service", async () => {
        const url = await presignAwsUrl({
            ...scope,
            service: "execute-api",
            url: "wss://a.example.com/production",
        });

        expect(url).toMatch(
            /^wss:\/\/a\.example\.com\/production\?.*&X-Amz-Signature=[0-9a-f]{64}$/,
        );
    });

    it.each([
        ["expiresIn", { expiresIn: 0 }],
        ["expiresIn", { expiresIn: 1.5 }],
        ["expiresIn", { expiresIn: 604_801 }],
        ["url", { url: "mailto:a@example.com" }],
        ["url", { url: `${host}/a?X-Amz-Expires=1` }],
        ["headers", { headers: { host: "a" } }],
        ["service", { service: "" }],
        ["secretAccessKey", { secretAccessKey: "hidden-secret " }],
    ])("refuses a wrong %s: %j", async (name, wrong) => {
        const call = presignAwsUrl({
            ...scope,
            url: `${host}/a`,
            sessionToken: "hidden-token",
            ...(wrong as object),
        });

        await expect(call).rejects.toBeInstanceOf(RangeError);
        await expect(call).rejects.toThrow(`presignAwsUrl: ${name} must be `);
        await expect(call).rejects.not.toThrow(/hidden|wJalr|AKIA/);
    });
});

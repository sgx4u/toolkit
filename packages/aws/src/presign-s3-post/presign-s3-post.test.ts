import { describe, expect, it } from "vitest";
import { presignS3Post } from "./presign-s3-post.js";

const scope = {
    accessKeyId: "AKIAIOSFODNN7EXAMPLE",
    secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    region: "us-east-1",
    now: Date.UTC(2013, 4, 24),
};
const example = {
    ...scope,
    now: Date.UTC(2015, 11, 29),
    url: "https://sigv4examplebucket.s3.amazonaws.com/",
    bucket: "sigv4examplebucket",
    maxBytes: 10_485_760,
};

/** The policy of a form, decoded. */
function readPolicy(fields: Record<string, string>): {
    expiration: string;
    conditions: unknown[];
} {
    const bytes = Uint8Array.from(atob(fields.policy!), (character) =>
        character.charCodeAt(0),
    );

    return JSON.parse(new TextDecoder().decode(bytes)) as ReturnType<
        typeof readPolicy
    >;
}

describe("presignS3Post", () => {
    it("writes the form of a prefix upload", async () => {
        const form = await presignS3Post({
            ...example,
            keyPrefix: "user/user1/",
            fieldPrefixes: { "Content-Type": "image/" },
        });

        expect(form.url).toBe("https://sigv4examplebucket.s3.amazonaws.com/");
        expect(Object.keys(form.fields)).toEqual([
            "key",
            "x-amz-algorithm",
            "x-amz-credential",
            "x-amz-date",
            "policy",
            "x-amz-signature",
        ]);
        expect(form.fields.key).toBe("user/user1/${filename}");
        expect(form.fields["x-amz-signature"]).toBe(
            "4fb83f7d353914c4871683df7f3af202057c1ec3bddf9ad39910d14571a86821",
        );
    });

    it("writes the conditions in order, with the token and UTF-8", async () => {
        const form = await presignS3Post({
            ...example,
            key: "photos/é 😀.png",
            minBytes: 1,
            expiresIn: 60,
            sessionToken: "token",
            fields: { acl: "private", "x-ignore-page": "1" },
            fieldPrefixes: { "x-amz-meta-tag": "", "X-Ignore-Other": "" },
        });

        expect(readPolicy(form.fields)).toEqual({
            expiration: "2015-12-29T00:01:00.000Z",
            conditions: [
                { bucket: "sigv4examplebucket" },
                { key: "photos/é 😀.png" },
                ["content-length-range", 1, 10_485_760],
                { acl: "private" },
                ["starts-with", "$x-amz-meta-tag", ""],
                { "x-amz-algorithm": "AWS4-HMAC-SHA256" },
                {
                    "x-amz-credential":
                        "AKIAIOSFODNN7EXAMPLE/20151229/us-east-1/s3/aws4_request",
                },
                { "x-amz-date": "20151229T000000Z" },
                { "x-amz-security-token": "token" },
            ],
        });
        expect(form.fields).toMatchObject({
            key: "photos/é 😀.png",
            acl: "private",
            "x-ignore-page": "1",
            "x-amz-security-token": "token",
        });
        expect(form.fields).not.toHaveProperty("x-amz-meta-tag");
    });

    it("limits the key with a starts-with condition", async () => {
        const form = await presignS3Post({ ...example, keyPrefix: "u/" });

        expect(readPolicy(form.fields).conditions[1]).toEqual([
            "starts-with",
            "$key",
            "u/",
        ]);
    });

    it("writes a dollar sign of a text as \\u0024 in the policy", async () => {
        const form = await presignS3Post({
            ...example,
            key: "a$b\\$c",
            fields: { "x-amz-meta-price": "$5" },
            fieldPrefixes: { "x-amz-meta-tag": "$" },
        });
        const policy = atob(form.fields.policy!);

        expect(policy).toContain(String.raw`{"key":"a\u0024b\\\u0024c"}`);
        expect(policy).toContain(String.raw`{"x-amz-meta-price":"\u00245"}`);
        expect(policy).toContain(
            String.raw`["starts-with","$x-amz-meta-tag","\u0024"]`,
        );
        expect(() => void JSON.parse(policy)).not.toThrow();
        expect(form.fields.key).toBe("a$b\\$c");
        expect(form.fields["x-amz-meta-price"]).toBe("$5");
    });

    it("leaves a line break in an x-ignore field", async () => {
        const form = await presignS3Post({
            ...example,
            key: "a",
            fields: { "x-ignore-note": "1\n2" },
        });

        expect(form.fields["x-ignore-note"]).toBe("1\n2");
    });

    it("drops a fragment and keeps the path of the URL", async () => {
        const form = await presignS3Post({
            ...example,
            url: "http://localhost:9000/my-bucket#a",
            key: "a",
        });

        expect(form.url).toBe("http://localhost:9000/my-bucket");
    });

    it.each([
        { key: "é".repeat(512) },
        { keyPrefix: "x".repeat(1024) },
        { key: "a", expiresIn: 1 },
        { key: "a", expiresIn: 604_800 },
        { key: "a", minBytes: 1, maxBytes: 1 },
    ])("accepts a value at a limit: %j", async (limit) => {
        await expect(
            presignS3Post({ ...example, ...limit }),
        ).resolves.toHaveProperty("fields.policy");
    });

    it.each([
        ["key", { key: "" }],
        ["key", { key: "é".repeat(513) }],
        ["key", { key: "a/${filename}" }],
        ["key", { key: "\uD800" }],
        ["keyPrefix", { key: undefined, keyPrefix: "" }],
        ["keyPrefix", { key: undefined, keyPrefix: "${filename}" }],
        ["keyPrefix", { key: undefined, keyPrefix: "x".repeat(1025) }],
        ["keyPrefix", { key: undefined, keyPrefix: "\uD800" }],
        ["key", { key: "a\nb" }],
        ["keyPrefix", { key: undefined, keyPrefix: "a\r/" }],
        ["fields", { fields: { "x-amz-meta-note": "l1\nl2" } }],
        ["fields", { fields: { "x-amz-meta-note": "l1\r\nl2" } }],
        ["fieldPrefixes", { fieldPrefixes: { "x-amz-meta-note": "l1\n" } }],
        ["bucket", { bucket: "" }],
        ["bucket", { bucket: undefined }],
        ["maxBytes", { maxBytes: 0 }],
        ["maxBytes", { maxBytes: 1.5 }],
        ["maxBytes", { maxBytes: Number.NaN }],
        ["minBytes", { minBytes: -1 }],
        ["minBytes", { minBytes: 2, maxBytes: 1 }],
        ["expiresIn", { expiresIn: 604_801 }],
        ["url", { url: "https://a.example.com/?a=1" }],
        ["url", { url: "bucket" }],
        ["fields", { fields: { Key: "a" } }],
        ["fields", { fields: { Policy: "a" } }],
        ["fields", { fields: { "X-Amz-Date": "a" } }],
        ["fields", { fields: { "x-amz-security-token": "hidden-token" } }],
        ["fields", { fields: { bucket: "a" } }],
        ["fields", { fields: { file: "a" } }],
        ["fields", { fields: { acl: "a", ACL: "b" } }],
        ["fields", { fields: { acl: "\uD800" } }],
        ["fields", { fields: { acl: undefined } }],
        ["fieldPrefixes", { fieldPrefixes: { "Content-Type": undefined } }],
        ["fieldPrefixes", { fieldPrefixes: { "x-amz-signature": "" } }],
        [
            "fieldPrefixes",
            {
                fields: { "Content-Type": "a" },
                fieldPrefixes: { "content-type": "" },
            },
        ],
    ])("refuses a wrong %s: %j", async (name, wrong) => {
        const call = presignS3Post({
            ...example,
            key: "a",
            sessionToken: "hidden-token",
            ...(wrong as object),
        });

        await expect(call).rejects.toBeInstanceOf(RangeError);
        await expect(call).rejects.toThrow(`presignS3Post: ${name} must be `);
        await expect(call).rejects.not.toThrow(/hidden|wJalr|AKIA/);
    });
});

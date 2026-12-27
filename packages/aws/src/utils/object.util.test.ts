import { describe, expect, it } from "vitest";
import { presignAwsUrl, presignS3Post, signAwsRequest } from "../index.js";

const scope = {
    accessKeyId: "AKIAIOSFODNN7EXAMPLE",
    secretAccessKey: "secret",
    region: "us-east-1",
};
const request = { ...scope, service: "s3", url: "https://a.example.com/a" };
const form = {
    ...scope,
    url: "https://a.example.com/",
    bucket: "bucket",
    key: "a",
    maxBytes: 1,
};

/** Every argument that is a record of texts, and a call that gives it. */
const calls: [string, string, (record: never) => Promise<unknown>][] = [
    [
        "signAwsRequest",
        "headers",
        (headers) => signAwsRequest({ ...request, headers }),
    ],
    [
        "presignAwsUrl",
        "headers",
        (headers) => presignAwsUrl({ ...request, headers }),
    ],
    ["presignS3Post", "fields", (fields) => presignS3Post({ ...form, fields })],
    [
        "presignS3Post",
        "fieldPrefixes",
        (fieldPrefixes) => presignS3Post({ ...form, fieldPrefixes }),
    ],
];

describe.each(calls)("%s with %s", (functionName, name, call) => {
    it.each([
        ["Headers", new Headers({ acl: "private" })],
        ["Map", new Map([["acl", "private"]])],
        ["URLSearchParams", new URLSearchParams("acl=private")],
        ["array", [["acl", "private"]]],
        ["null", null],
    ])("refuses a %s", async (_kind, record) => {
        await expect(call(record as never)).rejects.toThrow(
            new RegExp(`^${functionName}: ${name} must be a plain object, `),
        );
        await expect(call(record as never)).rejects.toBeInstanceOf(RangeError);
    });

    it("accepts an object without a prototype", async () => {
        const record = Object.assign(Object.create(null), { acl: "private" });

        await expect(call(record as never)).resolves.toBeDefined();
    });
});

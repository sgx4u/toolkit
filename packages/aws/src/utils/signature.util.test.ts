import { describe, expect, it } from "vitest";
import { signWithScope } from "./signature.util.js";

/*
 * The policy of the POST example in the Amazon S3 documentation, "Browser-Based
 * Upload using HTTP POST". Its lines end in CR LF and it is laid out
 * differently from the policy `presignS3Post` writes, so it is signed here.
 */
const examplePolicy = [
    '{ "expiration": "2015-12-30T12:00:00.000Z",',
    '  "conditions": [',
    '    {"bucket": "sigv4examplebucket"},',
    '    ["starts-with", "$key", "user/user1/"],',
    '    {"acl": "public-read"},',
    '    {"success_action_redirect": "http://sigv4examplebucket.s3.amazonaws.com/successful_upload.html"},',
    '    ["starts-with", "$Content-Type", "image/"],',
    '    {"x-amz-meta-uuid": "14365123651274"},',
    '    {"x-amz-server-side-encryption": "AES256"},',
    '    ["starts-with", "$x-amz-meta-tag", ""],',
    "",
    '    {"x-amz-credential": "AKIAIOSFODNN7EXAMPLE/20151229/us-east-1/s3/aws4_request"},',
    '    {"x-amz-algorithm": "AWS4-HMAC-SHA256"},',
    '    {"x-amz-date": "20151229T000000Z" }',
    "  ]",
    "}",
].join("\r\n");

describe("signWithScope", () => {
    it("gives the signature of the S3 POST example", async () => {
        await expect(
            signWithScope(
                {
                    secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
                    amzDate: "20151229T000000Z",
                    region: "us-east-1",
                    service: "s3",
                },
                btoa(examplePolicy),
            ),
        ).resolves.toBe(
            "8afdbf4008c03f22c2cd3cdb72e4afbb1f6a588f3255ac628749a66d7f09699e",
        );
    });
});

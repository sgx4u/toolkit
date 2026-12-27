/** The services whose paths and payloads are signed as Amazon S3 signs them. */
export const s3Services: ReadonlySet<string> = new Set([
    "s3",
    "s3-outposts",
    "s3-object-lambda",
]);

/** The payload hash that says the body is not signed. */
export const unsignedPayload = "UNSIGNED-PAYLOAD";

/** The name of the only signing algorithm of Signature Version 4 used here. */
export const signingAlgorithm = "AWS4-HMAC-SHA256";

/** How many lists and maps DynamoDB holds inside each other in one attribute. */
export const maximumDynamoDbNesting = 32;

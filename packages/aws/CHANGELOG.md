# @sgx4u/aws

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release: `signAwsRequest` signs a request to AWS or an S3-compatible service with Signature Version 4, `presignAwsUrl` writes a URL that works until it expires, `presignS3Post` makes a browser upload form limited in key, size and type, `formatS3ObjectUrl` writes the URL of an object with its key encoded, `presignCloudFrontUrl` and `createCloudFrontCookies` sign CloudFront access, `createAwsEventStreamParser` reads AWS event streams, and `encodeDynamoDbItem` and `decodeDynamoDbItem` convert DynamoDB items to and from typed JSON. The package ships ESM and CommonJS with types, needs Node 22.12 or newer and depends only on `@sgx4u/data-format`, `@sgx4u/security` and `@sgx4u/string`.

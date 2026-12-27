/**
 * One value in DynamoDB's typed JSON, such as `{ S: "Joe" }` or
 * `{ N: "35" }`. Binary values are Base64 text in raw JSON and in stream
 * events, and a `Uint8Array` in the AWS SDK.
 */
export type DynamoDbValueType =
    | { S: string }
    | { N: string }
    | { B: string | Uint8Array }
    | { BOOL: boolean }
    | { NULL: boolean }
    | { M: Record<string, DynamoDbValueType> }
    | { L: DynamoDbValueType[] }
    | { SS: string[] }
    | { NS: string[] }
    | { BS: (string | Uint8Array)[] };

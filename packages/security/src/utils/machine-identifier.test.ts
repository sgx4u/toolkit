import { describe, expect, it } from "vitest";
import { redactText } from "../redact-text/redact-text.js";
import type { NationalIdCountryType } from "../types/redaction.type.js";

const nationalIdCountries: readonly NationalIdCountryType[] = [
    "BE",
    "BG",
    "BR",
    "CA",
    "CH",
    "CL",
    "CN",
    "EE",
    "ES",
    "FI",
    "FR",
    "GB",
    "IT",
    "LT",
    "MX",
    "NL",
    "NO",
    "PL",
    "RO",
    "SE",
    "TR",
    "ZA",
];
const options = {
    phoneCountries: ["DE", "US", "IN", "GB", "FR"],
    nationalIdCountries,
};

const machineTexts = [
    "request 550e8400-e29b-41d4-a716-446655440000 done",
    "id 123e4567-e89b-12d3-a456-426614174000",
    "id b227218b-4810-4042-9462-5220f5115e51",
    "id 55ff1f4a-4298-4695-8024-7948a681de0b",
    "id=9B4469EF-7918-3948-F029-5B8584BC444E",
    "urn:uuid:978b3c2c-b188-5976-3362-17c636e759f6",
    "upload-13772219-4c2d-9075-1766-6ea0e78d017c.png",
    "job_f0de7bec-af79-8551-6591-bf2173c151ea_out",
    "event 01ARZ3NDEKTSV4RRFFQ69G5FAV",
    "commit 9fceb02d0ae598e95dc970b74767f19372d61af8",
    "HEAD at 8041500 (main)",
    "sha256:bb7ac46db2c7b0934b268cfb6a1a9fb3774951c79dc4809353487788f0086d26",
    "blob 0xc93b3d86dbf331082f2805700754591bfba974ba8175aff1",
    "traceparent: 00-ac3eb05ab5543586186989936fadd5c3-1fc057bad74ec811-01",
    "trace_id=701a2b364849482274065e24883b8efe status=200",
    "X-Amzn-Trace-Id: Root=1-85615027-ae520e5620f082d367bf47aa",
    "Root=1-a10b7f54-38fc3549f8f6043695318323",
    "at 2024-12-24T10:30:00.123Z",
    "build 20241224103000",
    "build 202412241030",
    "at 202401030618 ok",
    "at 20240101030102 ok",
    "run 20381118104957110",
    "backup-20261224103000.sql",
    "IMG_20241224_103000.jpg",
    "dump-20241224-103000.tar.gz",
    "stamp 20241224T103000Z",
    "1.4.2+build.20230619024547",
    "expires 1747987054",
    "ts=1747987054.123456",
    "t=1705314600123",
    "at 1705314600123456",
    "span_id=4989837866507853",
    "span_id=0484852277552291",
    "order 402-1234567-1234567",
    "order #5031037012",
    "Order number: 5031037012",
    "ticket #5031037012",
    "Ticket ID: 5031037012",
    "ORD-2024-000123",
    "invoice INV-53814478",
    "Invoice no. 53814478",
    "invoice 2024/000981",
    "v2.14.1-rc.3",
    "Chrome/120.0.6099.109",
    "left-pad@1.3.0 node-v22.12.0-win-x64.zip",
    "report-2024-12-24-v2.final.pdf",
    "scan_53814478.pdf",
    "main.67413879.chunk.js",
    'etag "q83vEjRWeJCrze8SNFZ4kA=="',
    "GET /api/users/203324210/orders/68054ceb-f3dd-4bfd-f3f4-5db62c70a54c?page=2",
    "https://x.com/i/status/1873400112233445566",
    "https://example.com/p/item-41852170-6482",
    "s3://bucket/2024/12/24/40201b23-c3ff-01f6-d123-00189ac57ec6.json.gz",
    "arn:aws:lambda:eu-west-1:236073283998:function:x",
    "2024-12-24 10:30:00,123 INFO [pid 28778] done in 3682 ms",
    "[482913.551204] eth0: link up",
    "message 1747987054.551204",
];

describe("ordinary machine text", () => {
    it.each(machineTexts)("leaves %s as it is", (text) => {
        expect(redactText({ text, ...options }).text).toBe(text);
    });

    it.each([
        ["from 192.168.10.254:8080", "from [IP_ADDRESS_1]:8080"],
        ["peer [2001:db8:1f::7]:443", "peer [[IP_ADDRESS_1]]:443"],
    ])("hides only the address in %s", (text, expected) => {
        expect(redactText({ text, ...options }).text).toBe(expected);
    });

    it.each([
        "phone=9876543210",
        "Mob-9876543210",
        "tel:9876543210",
        "Phone # 9876543210",
        "https://wa.me/919876543210",
        "https://a.example/x?phone=9876543210",
    ])("still finds the number in %s", (text) => {
        const { findings } = redactText({ text, ...options });

        expect(findings.map(({ kind }) => kind)).toEqual(["phoneNumber"]);
    });

    // The last four digits of the first number read as the time 00:16.
    it("leaves a national identity number that reads as a date-time", () => {
        const found = (text: string) => redactText({ text, ...options }).text;

        expect(found("198803200016")).toBe("198803200016");
        expect(found("19880320-0016")).toBe("[NATIONAL_ID_1]");
    });

    it("still finds a card number that stands alone", () => {
        const { text } = redactText("card 4111111111111111.");

        expect(text).toBe("card [CREDIT_CARD_1].");
    });
});

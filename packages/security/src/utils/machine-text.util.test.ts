import { listPhoneNumberCountries } from "@sgx4u/validate";
import { describe, expect, it } from "vitest";
import { redactText } from "../redact-text/redact-text.js";
import { hideMachineText } from "./machine-text.util.js";

const machineText = [
    "2024-01-15",
    "15-01-2024",
    "01/15/2024",
    "15.01.2024",
    "2024/01/15",
    "20240115",
    "2024-01-15 - 2024-02-20",
    "15.01.2024 - 20.02.2024",
    "2024-01-15 2024-02-20",
    "2024-01-15 10:30",
    "15-01-2024 10:30",
    "2023-07-04 18:45:00",
    "01/15/2024 10:30 PM",
    "2024-01-15T10:30:00.123+05:30",
    "20240115 103000",
    "10:30 15-01-2024",
    "[2024-01-15 10:30:00,123]",
    "2024-01-15 10.30.00",
    "15.01.2024 um 10.30",
    "2024-01-15-10-30-00",
    "10:30 - 11:45",
    "09.00-17.00",
    "v1.2.3",
    "10.0.26300",
    "10.15.7.19041",
    "build 2.14.150.12345",
    "Chrome/120.0.6099.109",
    "1.22.19 20.11.0",
    "192.168.1.1:8080",
    "203.0.113.254:65535",
    "192.168.001.001",
    "192.168.100.200/24",
    "$1,234,567.89",
    "INR 12,34,567.00",
    "1.234.567,89 EUR",
    "1 234 567,89",
    "₹12345678",
    "100 000 000",
    "€ 12.500.000",
    "order 402-1234567-1234567",
    "ORD-2024-000123",
    "INV/2024/0001234",
    "PO 2024-15-000981",
    "order #1234-5678-90",
    "ticket 402-1234567",
    "ref 2024.000.123456",
    "SKU 12-345-678",
    "#20240115-0001",
    "Root=1-35105662-18934c757c62dc5f4b14a9ca",
    "file-475979232-aa4671d4.js",
    "pod-86cf9e86-1234567890",
    "id 9876-543210-1234-5678",
    "12.9715987, 77.5945627",
    "-33.865143, 151.209900",
    "40.7128 -74.0060",
    "(48.858370, 2.294481)",
    "12.9716 77.5946",
    "1705314600.123456",
    "t=1705314600123",
    "[1234567.123456] kernel",
    "2024-01-15 10:30:00.123 INFO 12345 request done in 1234567 ms",
];

/** Machine text made of dates and times drawn with a fixed seed. */
function drawDates(count: number): string[] {
    let seed = 7;
    const draw = (below: number): string => {
        seed = (seed * 48271) % 2147483647;

        return String(seed % below).padStart(2, "0");
    };
    const drawn: string[] = [];
    for (let index = 0; index < count; index += 1) {
        const year = `20${draw(40)}`;
        const month = String(Number(draw(12)) + 1).padStart(2, "0");
        const day = String(Number(draw(28)) + 1).padStart(2, "0");
        const time = `${draw(24)}:${draw(60)}`;
        drawn.push(
            `${year}-${month}-${day}`,
            `${day}-${month}-${year} ${time}`,
            `${month}/${day}/${year}`,
            `${day}.${month}.${year}`,
            `${year}-${month}-${day}T${time}:${draw(60)}Z`,
            `${year}${month}${day}`,
        );
    }

    return drawn;
}

describe("machine text with phone countries", () => {
    const countries = listPhoneNumberCountries();
    const combinations = [["IN"], ["US", "IN"], ["US", "IN", "DE", "JP"]];

    it.each([...combinations, countries])(
        "stays with %s and more",
        (...phoneCountries) => {
            for (const text of [...machineText, ...drawDates(100)]) {
                const result = redactText({
                    text,
                    phoneCountries,
                    kinds: ["phoneNumber"],
                });
                expect(result.text).toBe(text);
            }
        },
    );

    it("stays with each country alone", () => {
        const text = machineText.join(" ; ");
        for (const country of countries) {
            const result = redactText({
                text,
                phoneCountries: [country],
                kinds: ["phoneNumber"],
            });
            expect([country, result.text]).toEqual([country, text]);
        }
    }, 30_000);

    it.each([
        ["98765 43210", "IN"],
        ["(201) 555-0123", "US"],
        ["201.555.0123", "US"],
        ["06.12.34.56.78", "FR"],
        ["022.123.45.67", "CH"],
        ["030 12345678", "DE"],
        ["090-1234-5678", "JP"],
        ["600 123 456", "ES"],
    ])("still finds %s", (number, country) => {
        const { text } = redactText({
            text: `2024-01-15 10:30 call ${number}`,
            phoneCountries: [country],
        });

        expect(text).toBe("2024-01-15 10:30 call [PHONE_NUMBER_1]");
    });

    it("keeps the length of the text", () => {
        expect(hideMachineText("at 10:30")).toBe("at |||||");
    });
});

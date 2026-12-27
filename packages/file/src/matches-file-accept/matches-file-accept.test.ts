import { describe, expect, it } from "vitest";
import { matchesFileAccept } from "./matches-file-accept.js";

describe("matchesFileAccept", () => {
    it.each([
        ["photo.PNG", "image/png", "image/*", true],
        ["photo.png", "image/png", "IMAGE/PNG", true],
        ["scan.pdf", "application/pdf", "image/*,.pdf", true],
        ["scan.pdf", "application/pdf", " image/* , application/pdf ", true],
        ["site.tar.gz", "application/gzip", ".tar.gz", true],
        ["site.gz", "application/gzip", ".tar.gz", false],
        ["a.csv", "text/csv; charset=utf-8", "text/csv", true],
        ["a.exe", "application/x-msdownload", "image/*,.pdf", false],
        ["notes.md", "", "text/markdown", true],
        ["IMG.HEIC", "", "image/*", true],
        ["notes.md", "application/octet-stream", ".md", true],
        ["a.png", "application/octet-stream", "image/*", true],
        ["a.bin", "application/octet-stream", "application/octet-stream", true],
        ["a.png", "text/plain", "image/*", false],
        ["pdf", "", "application/pdf", false],
        ["a.unknown", "", "image/*", false],
        ["a.png", "image/png", "pdf", false],
        ["a.zip", "application/x-zip-compressed", "application/zip", true],
        ["a.zip", "application/zip", "application/x-zip-compressed", true],
        ["favicon.ico", "", "image/x-icon", true],
        ["s.mp3", "audio/mpeg", "audio/mp3", true],
        ["a.js", "application/javascript", "text/javascript", true],
        ["a.jpg", "image/jpeg", "image/jpg", true],
        ["a.gz", "application/gzip", "application/x-gzip", true],
        ["a.rar", "application/vnd.rar", "application/x-rar-compressed", true],
        ["a.wav", "audio/wav", "audio/x-wav", true],
        ["a.wav", "audio/x-wav", "audio/*", true],
        ["a.xml", "text/xml", "text/*", true],
        ["a.CSV", "application/vnd.ms-excel", "text/csv", true],
        ["a.csv", "application/vnd.ms-excel", ".csv", true],
        ["a.csv", "application/vnd.ms-excel", "application/vnd.ms-excel", true],
        ["a.xls", "application/vnd.ms-excel", "text/csv", false],
        ["a.csv", "text/plain", "text/csv", false],
        ["anything", "", "", true],
        ["anything", "", " , ", true],
        ["anything", "", "*/*", true],
        ["anything", "", "*", true],
    ])("judges %s of %o by %o", (name, mimeType, accept, expected) => {
        expect(matchesFileAccept({ name, mimeType, accept })).toBe(expected);
    });

    it("takes a missing type as unknown", () => {
        expect(matchesFileAccept({ name: "a.jpg", accept: "image/*" })).toBe(
            true,
        );
    });

    it.each([
        ["clip.avi", "video/avi", "video/x-msvideo"],
        ["song.mid", "audio/mid", "audio/midi"],
        ["a.aac", "audio/vnd.dlna.adts", "audio/aac"],
        ["letter.rtf", "application/msword", "application/rtf"],
        ["letter.rtf", "application/msword", "text/rtf"],
    ])("accepts %s sent as %s, as Windows does", (name, mimeType, accept) => {
        expect(matchesFileAccept({ name, mimeType, accept })).toBe(true);
    });
});

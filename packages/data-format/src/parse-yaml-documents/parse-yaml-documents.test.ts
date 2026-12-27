import { describe, expect, it } from "vitest";
import { parseYamlDocuments } from "./parse-yaml-documents.js";

const manifests = `apiVersion: v1
kind: Service
metadata:
  name: web
  labels: {app: web}
spec:
  ports:
    - port: 80
      targetPort: http
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  annotations:
    note: |-
      first
      second
---
`;

describe("parseYamlDocuments", () => {
    it("reads a file of Kubernetes manifests", () => {
        expect(parseYamlDocuments(manifests)).toEqual({
            success: true,
            value: [
                {
                    apiVersion: "v1",
                    kind: "Service",
                    metadata: { name: "web", labels: { app: "web" } },
                    spec: { ports: [{ port: 80, targetPort: "http" }] },
                },
                {
                    apiVersion: "apps/v1",
                    kind: "Deployment",
                    metadata: {
                        name: "web",
                        annotations: { note: "first\nsecond" },
                    },
                },
                null,
            ],
        });
    });

    it.each([
        ["", []],
        ["...\n", []],
        ["a\n...\nb", ["a", "b"]],
        ["--- 1\n--- 2", [1, 2]],
    ])("reads %j", (text, value) => {
        expect(parseYamlDocuments(text)).toEqual({ success: true, value });
    });

    it("keeps an anchor inside its document", () => {
        expect(parseYamlDocuments("a: &x 1\n---\nb: *x")).toEqual({
            success: false,
            reason: "no anchor is named x",
            line: 3,
        });
    });

    it("merges maps when asked to", () => {
        expect(
            parseYamlDocuments({
                text: "a: &a {x: 1}\nb: {<<: *a}",
                hasMergeKeys: true,
            }),
        ).toMatchObject({ value: [{ b: { x: 1 } }] });
    });
});

import type { GraphNodeKindType } from "../graph/build-graph/build-graph.type.js";

/** Every node kind in plain words, as the page shows it. */
export const KIND_LABELS: Readonly<Record<GraphNodeKindType, string>> = {
    project: "project",
    package: "package",
    folder: "folder",
    file: "file",
    route: "route",
    more: "more nodes",
    function: "function",
    class: "class",
    method: "method",
    type: "type",
    const: "constant",
    "nest-module": "module",
    "nest-controller": "controller",
    "nest-provider": "provider",
    "nest-route": "route handler",
    "nest-dto": "DTO",
    "react-component": "component",
    hook: "hook",
    "next-page": "page",
    "next-layout": "layout",
    "next-route-handler": "route handler",
};

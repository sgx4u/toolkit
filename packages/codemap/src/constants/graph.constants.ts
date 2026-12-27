/** The start of a route's node id, such as `route:POST /bookmarks`. */
export const ROUTE_NODE_ID_PREFIX = "route:";

/** The start of the id of a `+N more` node, followed by the id of the layer it was folded out of. */
export const MORE_NODE_ID_PREFIX = "more:";

/** The width a node is drawn with, in the units of `x`. */
export const GRAPH_NODE_WIDTH = 210;

/** The height a node is drawn with, in the units of `y`. */
export const GRAPH_NODE_HEIGHT = 76;

/** The format version written as `schema` in `graph.json`. */
export const GRAPH_SCHEMA_VERSION = 1;

/** The map's data file, inside `out.view`. */
export const GRAPH_JSON_FILE = "graph.json";

/** The map's page, inside `out.view`. */
export const VIEW_HTML_FILE = "index.html";

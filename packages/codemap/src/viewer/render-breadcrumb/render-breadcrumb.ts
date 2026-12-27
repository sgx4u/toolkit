import { createElement } from "../create-element/create-element.js";
import type {
    CrumbType,
    ViewType,
} from "../create-navigation/create-navigation.type.js";
import { formatHash } from "../parse-hash/parse-hash.js";

/**
 * Builds the way from the project to the open layer, each step a link, and a
 * link back to the layer a ghost node was clicked in.
 */
export function renderBreadcrumb(
    view: Extract<ViewType, { kind: "layer" }>,
): HTMLElement {
    const steps = view.crumbs.map((crumb) =>
        createElement(
            "li",
            {},
            crumb.id === view.id
                ? createElement("span", { "aria-current": "page" }, crumb.label)
                : createLink(crumb),
        ),
    );

    return createElement(
        "nav",
        { class: "breadcrumb", "aria-label": "Breadcrumb" },
        createElement("ol", {}, ...steps),
        ...(view.origin === undefined
            ? []
            : [
                  createElement(
                      "p",
                      { class: "quiet" },
                      "Came from ",
                      createLink(view.origin),
                  ),
              ]),
    );
}

/** A link to the layer of one step. */
function createLink({ id, label }: CrumbType): HTMLElement {
    return createElement("a", { href: formatHash({ layer: id }) }, label);
}

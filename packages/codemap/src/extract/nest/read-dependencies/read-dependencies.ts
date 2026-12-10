import type { ConstructorDeclaration } from "ts-morph";
import type { DependencyFactType } from "../../extract-file-facts/extract-file-facts.type.js";
import { readParameters } from "../../read-parameters/read-parameters.js";
import { resolveClassId } from "../resolve-class-id/resolve-class-id.js";

/**
 * The constructor dependencies of a Nest class: each parameter's name and
 * type text, and `from`, the id of the class its type resolves to when that
 * class is on the map. A dependency injected by token or typed by an
 * interface or a package class has no `from`; it resolves by type only.
 *
 * @param options - The absolute root, the class's constructor, and optionally every listed source path.
 * @returns One dependency per constructor parameter, in order.
 */
export function readDependencies(options: {
    root: string;
    constructor: ConstructorDeclaration;
    sourcePaths?: ReadonlySet<string> | undefined;
}): DependencyFactType[] {
    const { root, constructor, sourcePaths } = options;
    const parameters = constructor.getParameters();
    return readParameters(parameters).map((parameter, index) => {
        const dependency: DependencyFactType = {
            name: parameter.name,
            type: parameter.type,
        };
        const from = resolveClassId({
            root,
            symbol: parameters[index]?.getType().getSymbol(),
            sourcePaths,
        });
        if (from !== undefined) {
            dependency.from = from;
        }
        return dependency;
    });
}

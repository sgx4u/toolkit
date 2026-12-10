import type { ConstructorDeclaration } from "ts-morph";
import type { DependencyFactType } from "../../extract-file-facts/extract-file-facts.type.js";
import { readParameters } from "../../read-parameters/read-parameters.js";
import { readForwardRefTarget } from "../read-forward-ref-target/read-forward-ref-target.js";
import { readNestDecoratorName } from "../read-nest-decorator/read-nest-decorator.js";
import { resolveClassId } from "../resolve-class-id/resolve-class-id.js";

/**
 * The constructor dependencies of a Nest class: each parameter's name and
 * type text, and `from`, the id of the class it resolves to when that class
 * is on the map: the class `@Inject(forwardRef(() => SomeService))` names,
 * or else the parameter's type. A dependency injected by any other token,
 * or typed by an interface or a package class, has no `from`.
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
        const declaration = parameters[index];
        const inject = declaration
            ?.getDecorators()
            .find((decorator) => readNestDecoratorName(decorator) === "Inject");
        const from =
            readForwardRefTarget({
                root,
                expression: inject?.getArguments()[0],
                sourcePaths,
            }) ??
            resolveClassId({
                root,
                symbol: declaration?.getType().getSymbol(),
                sourcePaths,
            });
        if (from !== undefined) {
            dependency.from = from;
        }
        return dependency;
    });
}

import { Node } from "ts-morph";
import type { ClassDeclaration } from "ts-morph";
import type {
    ModuleEntryFactType,
    ModuleFactType,
} from "../../extract-file-facts/extract-file-facts.type.js";
import { formatWithoutFunctions } from "../../format-without-functions/format-without-functions.js";
import { readConstValue } from "../../read-const-value/read-const-value.js";
import { readForwardRefTarget } from "../read-forward-ref-target/read-forward-ref-target.js";
import { readNestDecoratorName } from "../read-nest-decorator/read-nest-decorator.js";
import { resolveClassId } from "../resolve-class-id/resolve-class-id.js";

/** The `@Module()` lists a module fact records, in this order. */
const MODULE_LISTS = [
    "imports",
    "controllers",
    "providers",
    "exports",
] as const;

/**
 * The lists a `@Module()` decorator declares, each entry as the id of the class
 * it names when that class is on the map (directly or through `forwardRef(() =>
 * SomeModule)`), otherwise as its text with `unresolved: true` (a provider
 * object, `forRoot()`, `forwardRef()`, or a class from a package), with any
 * function in it replaced by `(…) => …`. A list named by a `const` is read from
 * it, and a list that is no array is one such flagged text.
 */
export function readModule(options: {
    root: string;
    declaration: ClassDeclaration;
    sourcePaths?: ReadonlySet<string> | undefined;
}): ModuleFactType {
    const { root, declaration, sourcePaths } = options;
    const decorator = declaration
        .getDecorators()
        .find((candidate) => readNestDecoratorName(candidate) === "Module");
    const [argument] = decorator?.getArguments() ?? [];
    const moduleFact: ModuleFactType = {};

    if (!Node.isObjectLiteralExpression(argument)) {
        return moduleFact;
    }

    for (const listName of MODULE_LISTS) {
        const property = argument.getProperty(listName);
        const value = Node.isPropertyAssignment(property)
            ? property.getInitializer()
            : Node.isShorthandPropertyAssignment(property)
              ? property.getNameNode()
              : undefined;
        if (value === undefined) {
            continue;
        }

        const list = readConstValue(value);
        if (!Node.isArrayLiteralExpression(list)) {
            moduleFact[listName] = [
                { text: formatWithoutFunctions(value), unresolved: true },
            ];
            continue;
        }

        moduleFact[listName] = list
            .getElements()
            .map((element): ModuleEntryFactType => {
                const id = Node.isIdentifier(element)
                    ? resolveClassId({
                          root,
                          symbol: element.getSymbol(),
                          sourcePaths,
                      })
                    : readForwardRefTarget({
                          root,
                          expression: element,
                          sourcePaths,
                      });

                return id === undefined
                    ? {
                          text: formatWithoutFunctions(element),
                          unresolved: true,
                      }
                    : { id };
            });
    }

    return moduleFact;
}

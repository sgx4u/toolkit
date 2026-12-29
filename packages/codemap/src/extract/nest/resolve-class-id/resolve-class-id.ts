import { Node } from "ts-morph";
import type { Symbol as MorphSymbol } from "ts-morph";
import { buildNodeId } from "../../build-node-id/build-node-id.js";
import { isMappedDeclaration } from "../../is-mapped-declaration/is-mapped-declaration.js";
import { toMappedFilePath } from "../../to-mapped-file-path/to-mapped-file-path.js";

/**
 * The node id of the class a symbol names, following imports and re-exports,
 * when that class is on the map; otherwise `undefined`.
 */
export function resolveClassId(options: {
    root: string;
    symbol: MorphSymbol | undefined;
    sourcePaths?: ReadonlySet<string> | undefined;
}): string | undefined {
    const { root, symbol, sourcePaths } = options;
    const target =
        symbol?.isAlias() === true ? symbol.getAliasedSymbol() : symbol;
    const declaration = target?.getDeclarations()[0];

    if (
        !Node.isClassDeclaration(declaration) ||
        !isMappedDeclaration(declaration) ||
        toMappedFilePath({
            root,
            sourceFile: declaration.getSourceFile(),
            sourcePaths,
        }) === undefined
    ) {
        return undefined;
    }

    return buildNodeId({ root, node: declaration });
}

import type {
    ArrowFunction,
    FunctionDeclaration,
    FunctionExpression,
} from "ts-morph";

/** A function a React component or hook can be written as. */
export type FunctionLikeType =
    FunctionDeclaration | FunctionExpression | ArrowFunction;

import { emitKeypressEvents } from "node:readline";
import type { Key } from "node:readline";
import { onAbort } from "@sgx4u/async";
import { getDisplayWidth } from "@sgx4u/string";
import type {
    PromptArgumentsType,
    PromptResultType,
    ValidateType,
} from "../types/prompt.type.js";
import type {
    PromptInputType,
    TerminalOutputType,
} from "../types/terminal.type.js";
import { composePromptFrame, wrapBehindSymbol } from "./frame.util.js";
import type { PromptBodyType } from "./frame.util.js";
import { createScreen } from "./screen.util.js";
import type { ScreenType, SizeType } from "./screen.util.js";
import {
    busyInputs,
    busyOutputs,
    cleanText,
    detectInteractive,
    fitText,
} from "./terminal.util.js";

/**
 * What a key did: it asked to submit an answer, it showed an error, or it
 * changed what is drawn.
 */
export type PromptActionType<Value> =
    | { type: "submit"; value: Value; answer: string }
    | { type: "error"; error: string }
    | { type: "edit" };

/** The part of a prompt that differs between the kinds of question. */
export type PromptViewType<Value> = {
    /** Reads one key. `undefined` means that it did nothing. */
    handleKey(
        text: string | undefined,
        key: Key,
    ): PromptActionType<Value> | undefined;
    /** The rows below the question. */
    render(size: SizeType): PromptBodyType;
    /** Whether Ctrl+D cancels. Without this function, it always does. */
    isBlank?(): boolean;
};

/** Why a prompt has no answer, with the message of its result. */
const failureMessages = {
    cancelled: "The question was cancelled",
    aborted: "The question was aborted",
    notInteractive:
        "Cannot ask a question: this is not an interactive terminal",
    inputEnded: "The input ended before the question was answered",
} as const;

type FailureReasonType = keyof typeof failureMessages;

/** What `openPrompt` needs from the checks before it. */
type PromptSessionType<Value> = {
    input: PromptInputType;
    output: TerminalOutputType;
    question: string;
    hint: string;
    signal: AbortSignal | undefined;
    view: PromptViewType<Value>;
    validate: ValidateType<Value> | undefined;
};

/** The state of a stream that Node's types of a readable stream leave out. */
type StreamStateType = {
    readableFlowing?: boolean | null;
    readableEnded?: boolean;
    destroyed?: boolean;
};

/**
 * Asks one question: ends at once when it cannot be asked, and else reads keys
 * until the view submits an answer or something ends the prompt.
 *
 * @throws `Error` when the input or the output is in use.
 */
export async function runPrompt<Value>({
    functionName,
    options,
    view,
    hint = "",
    validate,
}: {
    functionName: string;
    options: PromptArgumentsType;
    view: PromptViewType<Value>;
    /** Shown after the question while it is open. */
    hint?: string;
    validate?: ValidateType<Value> | undefined;
}): Promise<PromptResultType<Value>> {
    const {
        input = process.stdin,
        output = process.stderr,
        signal,
        isInteractive,
    } = options;
    if (signal?.aborted) return fail("aborted");
    if (!(isInteractive ?? detectInteractive([input, output]))) {
        return fail("notInteractive");
    }

    if (busyInputs.has(input) || busyOutputs.has(output)) {
        throw new Error(
            `${functionName}: the input or the output is already in use`,
        );
    }

    const state = input as StreamStateType;
    if (state.readableEnded || state.destroyed) return fail("inputEnded");

    return openPrompt({
        input,
        output,
        question: cleanText(options.question).trimEnd(),
        hint,
        signal,
        view,
        validate,
    });
}

/** The result of a prompt that has no answer. */
function fail<Value>(reason: FailureReasonType): PromptResultType<Value> {
    return { success: false, reason, message: failureMessages[reason] };
}

/** Takes over the streams, draws the prompt and waits for its end. */
function openPrompt<Value>({
    input,
    output,
    question,
    hint,
    signal,
    view,
    validate,
}: PromptSessionType<Value>): Promise<PromptResultType<Value>> {
    return new Promise((resolve, reject) => {
        const screen = createScreen(output);
        const state = input as StreamStateType;
        const wasRaw = input.isRaw === true;
        const wasFlowing = state.readableFlowing === true;
        let error: string | undefined;
        let pendingDraw: NodeJS.Immediate | undefined;
        let isValidating = false;
        let isEnded = false;
        let stopListening = (): void => undefined;

        const draw = (): void => {
            pendingDraw = undefined;
            try {
                const size = screen.getSize();
                screen.draw(
                    composePromptFrame({
                        output,
                        question: hint ? `${question} ${hint}` : question,
                        renderBody: view.render,
                        error,
                        size,
                    }),
                );
            } catch (thrown) {
                crash(thrown);
            }
        };
        const scheduleDraw = (): void => {
            if (!isEnded) pendingDraw ??= setImmediate(draw);
        };

        const close = (answer: string | undefined): void => {
            isEnded = true;
            clearImmediate(pendingDraw);
            input.removeListener("keypress", handleKeypress);
            input.removeListener("end", handleInputEnd);
            input.removeListener("close", handleInputEnd);
            input.removeListener("error", handleInputEnd);
            output.removeListener("resize", scheduleDraw);
            process.removeListener("exit", leaveRawMode);
            stopListening();
            busyInputs.delete(input);
            busyOutputs.delete(output);
            try {
                input.setRawMode?.(wasRaw);
            } catch {
                // A terminal that is gone has no mode to restore.
            }

            if (!wasFlowing) input.pause();
            try {
                drawEnd({ screen, output, question, answer });
            } catch (thrown) {
                // An output that cannot be written to must not leave the
                // promise open.
                reject(thrown as Error);
            }
        };
        const succeed = (value: Value, answer: string): void => {
            close(answer);
            resolve({ success: true, value });
        };
        const end = (reason: FailureReasonType): void => {
            if (isEnded) return;
            close(undefined);
            resolve(fail(reason));
        };
        const crash = (thrown: unknown): void => {
            if (isEnded) return;
            close(undefined);
            reject(thrown);
        };

        const settle = (
            message: string | undefined,
            value: Value,
            answer: string,
        ): void => {
            if (isEnded) return;
            isValidating = false;
            if (message === undefined) {
                succeed(value, answer);
                return;
            }

            error = cleanText(message) || "This answer is not valid";
            scheduleDraw();
        };
        const submit = (value: Value, answer: string): void => {
            const checked = validate?.(value);
            if (typeof checked !== "object") {
                settle(checked, value, answer);
                return;
            }

            isValidating = true;
            checked.then(
                (message) => settle(message, value, answer),
                (thrown: unknown) => crash(thrown),
            );
        };
        const handleKeypress = (text: string | undefined, key: Key): void => {
            try {
                // After Escape, Ctrl+C arrives as part of one sequence.
                if (key.sequence?.endsWith("\u0003")) {
                    end("cancelled");
                    return;
                }

                if (isValidating) return;
                if (key.ctrl && key.name === "d") {
                    if (view.isBlank?.() ?? true) end("cancelled");
                    return;
                }

                const action = view.handleKey(text, key);
                if (action === undefined) return;
                if (action.type === "submit") {
                    submit(action.value, action.answer);
                    return;
                }

                error = action.type === "error" ? action.error : undefined;
                scheduleDraw();
            } catch (thrown) {
                crash(thrown);
            }
        };
        const handleInputEnd = (): void => end("inputEnded");
        const leaveRawMode = (): void => {
            input.setRawMode?.(false);
        };

        busyInputs.add(input);
        busyOutputs.add(output);
        input.on("end", handleInputEnd);
        input.on("close", handleInputEnd);
        input.on("error", handleInputEnd);
        process.on("exit", leaveRawMode);
        try {
            input.setRawMode?.(true);
        } catch {
            end("inputEnded");
            return;
        }

        if (state.destroyed) {
            // `tty.ReadStream` reports a failed mode change as a later error.
            input.once("error", () => undefined);
            end("inputEnded");
            return;
        }

        stopListening = onAbort({ signal, listener: () => end("aborted") });
        emitKeypressEvents(input);
        input.on("keypress", handleKeypress);
        output.on("resize", scheduleDraw);
        draw();
        // A first draw that failed has closed the prompt and paused the input.
        if (!isEnded) input.resume();
    });
}

/**
 * Replaces the open prompt with what stays on the screen: the question with
 * its answer, or the question marked as not answered.
 */
function drawEnd({
    screen,
    output,
    question,
    answer,
}: {
    screen: ScreenType;
    output: TerminalOutputType;
    question: string;
    answer: string | undefined;
}): void {
    const { width } = screen.getSize();
    const isAnswered = answer !== undefined;
    const separator = /[?:]$/u.test(question) ? " " : ": ";
    const text = isAnswered
        ? question + separator + fitAnswer(question + separator, answer, width)
        : question;
    screen.draw({
        rows: wrapBehindSymbol({
            output,
            symbol: isAnswered ? "√" : "×",
            color: isAnswered ? "green" : "red",
            text,
            width,
        }),
    });
    output.write("\n");
}

/**
 * The answer cut to what is left of the row of `lead`, or, when that is under
 * 4 columns, to a row of its own.
 */
function fitAnswer(lead: string, answer: string, width: number): string {
    const room = width - 2 - getDisplayWidth(lead);

    return fitText(answer, room < 4 ? width - 2 : room);
}

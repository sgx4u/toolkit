import { PassThrough } from "node:stream";
import xterm from "@xterm/headless";

/** The keys of a terminal, as the codes it sends. */
export const keys = {
    enter: "\r",
    up: "\u001B[A",
    down: "\u001B[B",
    right: "\u001B[C",
    left: "\u001B[D",
    home: "\u001B[H",
    end: "\u001B[F",
    delete: "\u001B[3~",
    pageUp: "\u001B[5~",
    pageDown: "\u001B[6~",
    backspace: "\u007F",
    controlC: "\u0003",
    controlD: "\u0004",
    controlU: "\u0015",
} as const;

/** The fake streams, and what reads and drives them. */
export type FakeTerminalType = {
    input: PassThrough & {
        isTTY?: boolean;
        isRaw: boolean;
        setRawMode(mode: boolean): void;
    };
    output: PassThrough & {
        isTTY?: boolean;
        columns: number;
        rows: number;
    };
    written: string[];
    rawModes: boolean[];
    options: {
        input: FakeTerminalType["input"];
        output: FakeTerminalType["output"];
        isInteractive: boolean;
    };
    press(...chunks: string[]): Promise<void>;
    screen(): Promise<string[]>;
    cursor(): Promise<{ row: number; column: number }>;
    resize(columns: number): Promise<void>;
};

/** Waits until streams and deferred draws have run. */
export async function settle(): Promise<void> {
    for (let turn = 0; turn < 3; turn += 1) {
        await new Promise((resolve) => setImmediate(resolve));
    }
}

/**
 * A terminal without a window: an input that records raw mode, and an output
 * that `@xterm/headless` renders, so that tests read the screen.
 */
export function createFakeTerminal({
    columns = 80,
    rows = 24,
}: { columns?: number; rows?: number } = {}): FakeTerminalType {
    const terminal = new xterm.Terminal({
        cols: columns,
        rows,
        convertEol: true,
        allowProposedApi: true,
    });
    const rawModes: boolean[] = [];
    const input: FakeTerminalType["input"] = Object.assign(new PassThrough(), {
        isRaw: false,
        setRawMode(mode: boolean) {
            rawModes.push(mode);
            input.isRaw = mode;
        },
    });
    const written: string[] = [];
    const output = Object.assign(new PassThrough(), { columns, rows });
    output.on("data", (chunk: Buffer) => {
        written.push(chunk.toString());
        terminal.write(chunk.toString());
    });

    /** Lets everything written reach the screen. */
    const flush = async (): Promise<void> => {
        await settle();
        await new Promise<void>((resolve) => terminal.write("", resolve));
    };

    return {
        input,
        output,
        written,
        rawModes,
        options: { input, output, isInteractive: true },
        /** Types `chunks`, one after another. */
        async press(...chunks: string[]): Promise<void> {
            await settle();
            for (const chunk of chunks) {
                input.write(chunk);
                await settle();
            }
        },
        /** The rows on the screen, without the empty rows at the end. */
        async screen(): Promise<string[]> {
            await flush();
            const buffer = terminal.buffer.active;
            const lines = Array.from(
                { length: buffer.length },
                (_, index) =>
                    buffer.getLine(index)?.translateToString(true).trimEnd() ??
                    "",
            );
            while (lines.at(-1) === "") lines.pop();

            return lines;
        },
        /** Where the cursor is, from the top of the screen. */
        async cursor(): Promise<{ row: number; column: number }> {
            await flush();
            const buffer = terminal.buffer.active;

            return {
                row: buffer.baseY + buffer.cursorY,
                column: buffer.cursorX,
            };
        },
        /** Changes the width, as a resized window does. */
        async resize(nextColumns: number): Promise<void> {
            await flush();
            terminal.resize(nextColumns, rows);
            output.columns = nextColumns;
            output.emit("resize");
            await flush();
        },
    };
}

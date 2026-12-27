import type { ReactNode } from "react";

/** Frames every Shelf page. */
export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}

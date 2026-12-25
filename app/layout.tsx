import type { Metadata, Viewport } from "next";
import Wayfare from "../components/wayfare";
import { today } from "../lib/types";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gajwel-MindSpace carpool",
  description:
    "Share the miles and split the cost. Find and offer rides with Gajwel-MindSpace carpool.",
  // Prevent iOS from converting rendered text into links before hydration.
  formatDetection: {
    telephone: false,
    date: false,
    email: false,
    address: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#121b2b",
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // Chrome on iOS injects a remote frame token on the document element.
    <html lang="en-IN" suppressHydrationWarning>
      <body className="font-sans antialiased [&_button:not(:disabled)]:cursor-pointer [&_button:disabled]:opacity-50 [&_h1:not([class])]:text-3xl [&_h1:not([class])]:leading-tight [&_h1:not([class])]:font-bold [&_h1:not([class])]:tracking-tight [&_h2:not([class])]:text-base [&_h2:not([class])]:leading-snug [&_h2:not([class])]:font-bold [&_p:not([class])]:text-sm [&_p:not([class])]:leading-relaxed [&_small:not([class])]:block [&_small:not([class])]:text-xs [&_small:not([class])]:text-zinc-600 [&_:is(a,button,input,select,textarea):focus-visible]:outline-2 [&_:is(a,button,input,select,textarea):focus-visible]:outline-offset-2 [&_:is(a,button,input,select,textarea):focus-visible]:outline-amber-600">
        <Wayfare initialDate={today()} />
        {children}
      </body>
    </html>
  );
}

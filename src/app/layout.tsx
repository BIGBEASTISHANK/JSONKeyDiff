import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "@/styles/global.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#101418",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: {
    default: "JSONKeyDiff | Compare JSON by Entry, Not by Line",
    template: "%s | JSONKeyDiff",
  },
  description:
    "Compare two JSON files or payloads by key and entry regardless of position. Powered by a Web Worker for large JSON files with instant, private, client-side diffing.",
  applicationName: "JSONKeyDiff",
  keywords: [
    "json diff",
    "json compare",
    "jsonkeydiff",
    "order-insensitive json diff",
    "compare json online",
    "json key comparison",
    "large json diff",
  ],
  authors: [{ name: "JSONKeyDiff" }],
  creator: "JSONKeyDiff",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo.png", type: "image/png" },
    ],
    apple: "/logo.png",
  },
  openGraph: {
    type: "website",
    title: "JSONKeyDiff | Compare JSON by Entry, Not by Line",
    description:
      "Fast, client-side JSON comparison that matches keys and array entries regardless of order or position.",
    siteName: "JSONKeyDiff",
    images: [
      {
        url: "/logo.png",
        width: 512,
        height: 512,
        alt: "JSONKeyDiff Logo",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "JSONKeyDiff | Compare JSON by Entry, Not by Line",
    description:
      "Fast, client-side JSON comparison that matches keys and array entries regardless of order or position.",
    images: ["/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

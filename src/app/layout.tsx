import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { PwaManager } from "@/components/PwaManager";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#2F6B3A",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  applicationName: "avicola",
  title: process.env.NEXT_PUBLIC_APP_NAME || "avicola",
  description:
    "Participação transparente em lotes de avicultura em Moçambique. O retorno não é garantido.",
  appleWebApp: {
    capable: true,
    title: "avicola",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <head>
        <link
          rel="preconnect"
          href="https://firestore.googleapis.com"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-screen bg-[#FBF7EF] text-[#18221B]">
        {children}
        <PwaManager />
      </body>
    </html>
  );
}

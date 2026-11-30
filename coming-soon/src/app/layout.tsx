import type { Metadata } from "next";
import { Poppins, Inter } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://khetivo.com"),
  title: "Khetivo | Coming Soon — Smart Agriculture & Precision Farm OS",
  description:
    "Khetivo is launching soon. An all-in-one precision farm management platform for Indian farmers: live farm weather, multi-farm GPS, PAU crop advisories, fleet & inventory, and mandi ledger.",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://khetivo.com",
    siteName: "Khetivo",
    title: "Khetivo | Coming Soon — Precision Farm Management",
    description:
      "Smarter farming and better harvests are on the way. Join the early access waitlist for Khetivo.",
    images: [{ url: "/logo-khetivo.png", width: 800, height: 400, alt: "Khetivo Logo" }],
  },
  verification: {
    google: "FZXBxzEmDVx6yIYqTywA-27GJmGcUzJZXkdfoEcdTn4",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--color-background)] text-[var(--color-text)]">
        {children}
      </body>
    </html>
  );
}

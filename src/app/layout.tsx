import type { Metadata } from "next";
import { Blinker, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppLayout } from "@/components/AppLayout";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

// Prosper brand typeface, used by the customer portal and partner workspace.
// Blinker has no 500: four weights, as in prosper-customer-portal.
const blinker = Blinker({
  variable: "--font-brand",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Prosper Command",
  description: "Command Center for Prosper Manufacturing — print, pack, fulfill.",
  icons: {
    icon: "https://www.prosper-mfg.com/prosperavi.png",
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
      className={`${geistSans.variable} ${geistMono.variable} ${blinker.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans text-foreground">
        <AppLayout>{children}</AppLayout>
      </body>
    </html>
  );
}

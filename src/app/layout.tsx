import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { ThemeProvider } from "@/components/theme-provider";
import { ModeToggle } from "@/components/mode-toggle";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "JobpicViewer",
  description: "Read-only developer dashboard for Essence production Firebase",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <div className="min-h-screen bg-background">
            <header className="border-b">
              <div className="flex h-14 items-center px-6">
                <Link
                  href="/users"
                  className="text-lg font-semibold tracking-tight"
                >
                  JobpicViewer
                </Link>
                <span className="ml-3 text-xs text-muted-foreground">
                  essence-prod
                </span>
                <div className="ml-auto">
                  <ModeToggle />
                </div>
              </div>
            </header>
            <main className="px-6 py-6">{children}</main>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}

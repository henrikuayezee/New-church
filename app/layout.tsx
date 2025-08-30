import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { SessionProvider } from '@/components/providers/session-provider';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Church Attendance Management System",
  description: "Professional church attendance tracking and management system built with Next.js",
  keywords: ["church", "attendance", "management", "tracking", "Next.js"],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getServerSession(authOptions);

  return (
    <html lang="en" suppressHydrationWarnings>
      <body className={`${inter.variable} font-sans antialiased min-h-screen bg-background`}>
        <ErrorBoundary>
          <SessionProvider session={session}>
            {children}
          </SessionProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { StudentProvider } from "@/components/StudentContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "CampusPulse AI — NMIT Placement Readiness & TPO Intelligence",
  description:
    "Explainable placement readiness scoring, dependency-ordered adaptive roadmaps, hybrid mock interview coaching, and institutional TPO analytics.",
  icons: {
    icon: "/nmit-logo.png",
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var r=localStorage.getItem('campuspulse_state_v1');if(r){var p=JSON.parse(r);if(p&&p.darkMode===true){document.documentElement.classList.add('dark');}}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--indigo-9)] focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
        >
          Skip to main content
        </a>
        <StudentProvider>
          <Navbar />
          <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-6 outline-none sm:px-6 lg:py-8">
            {children}
          </main>
        </StudentProvider>
      </body>
    </html>
  );
}

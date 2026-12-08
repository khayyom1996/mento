import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LanguageProvider } from "@/components/LanguageProvider";
import { LearningProvider } from "@/components/LearningProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "katex/dist/katex.min.css";
import "./globals.css";
import "./learning-spaces.css";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://mento.kz";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "Mento.kz — AI-ментор, который учит думать",
  description:
    "Персональный AI-ментор для школьников 5–9 классов (РУС · ҚАЗ · ТОҶ): не решает задачи за ребёнка, а пошагово объясняет тему и проверяет понимание.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Mento.kz — AI-ментор для школьников",
    description:
      "Не решает задачи за ребёнка — помогает понять тему пошагово. Русский, казахский и таджикский языки.",
    url: appUrl,
    siteName: "Mento.kz",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" className="h-full antialiased">
      <body>
        <LanguageProvider>
          <LearningProvider>
            <a href="#main-content" className="skip-link">
              К содержимому
            </a>
            <Header />
            <div className="app-content">
              <main id="main-content" className="app-main">
                {children}
              </main>
              <Footer />
            </div>
          </LearningProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}

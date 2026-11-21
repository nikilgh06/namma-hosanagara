import type { Metadata, Viewport } from "next";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import LanguageProvider from "@/components/LanguageProvider";
import { getLang } from "@/lib/i18n/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "ನಮ್ಮ ಹೊಸನಗರ - ಗ್ರಾಮೀಣ ಸೇವೆಗಳು",
  description: "ಹೊಸನಗರ, ರಿಪ್ಪನ್‌ಪೇಟೆ, ಸಾಗರ ಭಾಗದ ಅಡಿಕೆ ಕೊನೆ ಕೀಳುವವರು, ಪೈಪ್ ರಿಪೇರಿ, ಮೆಕ್ಯಾನಿಕ್, ಎಲೆಕ್ಟ್ರಿಷಿಯನ್ ಮತ್ತು ಇತರ ಸ್ಥಳೀಯ ಸೇವಾದಾರರ ಸಂಪರ್ಕ.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ನಮ್ಮ ಹೊಸನಗರ",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

// Pinch-zoom stays enabled: many users are older farmers reading small Kannada text.
export const viewport: Viewport = {
  themeColor: "#15803d",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const lang = await getLang();
  return (
    <html lang={lang}>
      <body className="min-h-screen bg-slate-50 flex flex-col justify-between antialiased">
        <LanguageProvider lang={lang}>{children}</LanguageProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}

import { Outfit, Noto_Sans_Sinhala } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/config/siteConfig";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});

const notoSinhala = Noto_Sans_Sinhala({
  variable: "--font-noto-sinhala",
  subsets: ["sinhala"],
  display: "swap",
});

export const metadata = {
  title: `${siteConfig.brandName} | LMS`,
  description: siteConfig.tagline,
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="si"
      suppressHydrationWarning
      className={`${outfit.variable} ${notoSinhala.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
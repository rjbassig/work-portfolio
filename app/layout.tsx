import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { PageMeta } from "@/components/page-meta";
import { ThemeToggle } from "@/components/theme-toggle";
import { CinematicIntro } from "@/components/cinematic-intro";

const siteTitle = "randall bassig";
const siteDescription = "randall's portfolio";

export const metadata: Metadata = {
  title: siteTitle,
  description: siteDescription,
  metadataBase: new URL("https://rjbassig.dev"),
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: { title: siteTitle, description: siteDescription, siteName: siteDescription, type: "website", url: "/" },
  twitter: { card: "summary", title: siteTitle, description: siteDescription },
  icons: {
    icon: [
      { url: "/icon-48.png", type: "image/png", sizes: "48x48" },
      { url: "/icon-96.png", type: "image/png", sizes: "96x96" },
      { url: "/favicon.ico", type: "image/x-icon" },
    ],
    shortcut: "/favicon.ico",
    apple: "/icon-96.png",
  },
};
const themeScript = `try{var t=localStorage.getItem('theme');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch(e){document.documentElement.dataset.theme='dark'}`;
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" data-theme="dark"><body><script dangerouslySetInnerHTML={{ __html: themeScript }} /><CinematicIntro /><Header /><div className="global-actions"><ThemeToggle /></div><main><PageMeta />{children}</main><Footer /></body></html>; }

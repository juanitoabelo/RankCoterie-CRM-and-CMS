import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import { getThemeStyles, renderCustomFontFaces, renderGlobalStyleGuide, renderThemeSettingsCSS } from "@/lib/theme-styles.server";
import { renderGoogleFontHref } from "@/lib/theme-settings";
import { GoogleFonts } from "@/components/site/GoogleFonts";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  // Only preloaded when the active theme actually selects this font.
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Rank Coterie Directory",
  description: "Localized business directory with paid listings and SEO-ready region pages",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Tenant theme + fonts are TTL-cached server-side (see lib/theme-styles.server.ts)
  // so this layout — which wraps every route — stays a cache hit per request.
  const { guide, themeSettings, noindex, customFonts } = await getThemeStyles();
  const fontFaceCSS = renderCustomFontFaces(customFonts);
  const usesGeistSans = JSON.stringify({ guide, themeSettings }).includes("--font-geist-sans");
  const fontClasses = [
    usesGeistSans ? geistSans.variable : null,
    geistMono.variable,
    inter.variable,
    "h-full",
    "antialiased",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <html lang="en" className={fontClasses}>
      <head>
        {fontFaceCSS && (
          <style dangerouslySetInnerHTML={{ __html: fontFaceCSS }} />
        )}
        <style dangerouslySetInnerHTML={{ __html: renderGlobalStyleGuide(guide) }} />
        <style dangerouslySetInnerHTML={{ __html: renderThemeSettingsCSS(themeSettings, customFonts) }} />
        {renderGoogleFontHref(themeSettings.fonts, customFonts) && (
          <GoogleFonts href={renderGoogleFontHref(themeSettings.fonts, customFonts)} />
        )}
        <link rel="preconnect" href="https://www.googletagmanager.com" crossOrigin="" />
        <link rel="preconnect" href="https://www.google.com" crossOrigin="" />
        <link rel="preconnect" href="https://connect.facebook.net" crossOrigin="" />
        <link rel="preconnect" href="https://static.cloudflareinsights.com" crossOrigin="" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link rel="dns-prefetch" href="https://www.google.com" />
        <link rel="dns-prefetch" href="https://connect.facebook.net" />
        <link rel="dns-prefetch" href="https://static.cloudflareinsights.com" />
        {noindex && <meta name="robots" content="noindex, nofollow" />}
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { getLocale, getTranslations } from "next-intl/server";
// 글꼴은 HSK 대비 사이트와 동일(Spectral · IBM Plex · Noto SC, 아래 Google Fonts <link>).
import "./globals.css";
import SeasonScene from "@/components/theme/SeasonScene";
import { THEME_INIT_SCRIPT } from "@/lib/theme/preferences";

export const viewport: Viewport = {
  // HSK 사이트 배경색(라이트 #e8f0ee / 다크 #141a1c)
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e8f0ee" },
    { media: "(prefers-color-scheme: dark)", color: "#141a1c" },
  ],
  // Lock to device width / no auto-zoom on input focus (iOS Safari) but still
  // let users pinch-zoom for accessibility — `maximumScale` is intentionally
  // omitted so the WCAG 1.4.4 zoom requirement is preserved.
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: t("appName"),
    description: t("tagline"),
    manifest: "/manifest.json",
    icons: {
      icon: [
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    appleWebApp: {
      capable: true,
      // 'default' = 상태바를 테마 색(HSK 배경색)에 맞춤.
      // 'black-translucent' overlays content behind the status bar; we don't
      // because our app pages haven't been audited for safe-area insets.
      statusBarStyle: "default",
      title: "errornote",
      startupImage: [
        {
          url: "/icons/apple-splash-2048-2732.png",
          media:
            "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
        },
        {
          url: "/icons/apple-splash-1668-2388.png",
          media:
            "(device-width: 834px) and (device-height: 1194px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
        },
        {
          url: "/icons/apple-splash-1284-2778.png",
          media:
            "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
        },
        {
          url: "/icons/apple-splash-1170-2532.png",
          media:
            "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
        },
      ],
    },
    formatDetection: {
      // Auto-linking phone numbers / emails inside Chinese / mixed-script text
      // produced false positives in the analyze annotations.
      telephone: false,
      email: false,
      address: false,
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  return (
    // data-theme / data-season 은 THEME_INIT_SCRIPT 가 서버 렌더 후 붙이므로 경고 억제
    <html lang={locale} suppressHydrationWarning>
      <head>
        {/* 테마·계절을 첫 페인트 전에 적용(깜빡임 방지) */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/* 학생 화면 보기 모드(📱 모바일로 보기)를 첫 페인트 전에 적용 */}
        <script
          dangerouslySetInnerHTML={{
            __html: "try{if(localStorage.getItem('en-view')==='mobile')document.documentElement.dataset.view='mobile'}catch(e){}",
          }}
        />
        {/* HSK 대비 사이트와 같은 글꼴 묶음. 대형 CJK 스타일시트가 첫 페인트를 막지 않도록
            media="print" 로 받아 로드 후 all 로 승격한다. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          id="hsk-fonts"
          href="https://fonts.googleapis.com/css2?family=Spectral:ital,wght@0,500;0,600;1,500&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@500&family=Noto+Serif+SC:wght@500;700&family=Noto+Sans+SC:wght@400;500&display=swap"
          rel="stylesheet"
          media="print"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: "var l=document.getElementById('hsk-fonts');if(l){l.media='all'}",
          }}
        />
      </head>
      <body>
        <SeasonScene />
        {children}
      </body>
    </html>
  );
}

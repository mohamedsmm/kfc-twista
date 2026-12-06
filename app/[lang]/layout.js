import { IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { TabBar, Pwa } from "./shop/client";

const plex = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-plex"
});

export const SITE = "https://kfc.twista.eg";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#FF5500"
};

const meta = {
  ar: {
    title: "كنتاكي شرم الشيخ — المنيو والأسعار والتوصيل | Twista",
    description:
      "منيو كنتاكي شرم الشيخ كامل بالأسعار، توصيل لحد باب فندقك في خليج نعمة والهضبة وسوهو وخليج نبق والسوق القديم خلال 22–32 دقيقة عبر Twista.",
    og: "كنتاكي شرم الشيخ — المنيو والأسعار والتوصيل"
  },
  en: {
    title: "KFC Sharm El Sheikh — Menu, Prices & Delivery | Twista",
    description:
      "The full KFC Sharm El Sheikh menu with prices. Delivered to your hotel door in Naama Bay, Hadaba, Soho, Nabq Bay and the Old Market in 22–32 minutes with Twista.",
    og: "KFC Sharm El Sheikh — Menu, Prices & Delivery"
  }
};

export function generateStaticParams() {
  return [{ lang: "ar" }, { lang: "en" }];
}

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const m = meta[lang] || meta.ar;
  const other = lang === "ar" ? "en" : "ar";
  return {
    metadataBase: new URL(SITE),
    title: m.title,
    description: m.description,
    alternates: {
      canonical: `/${lang}`,
      languages: { ar: "/ar", en: "/en", "x-default": "/ar" }
    },
    openGraph: {
      title: m.og,
      description: m.description,
      url: `/${lang}`,
      siteName: "Twista",
      locale: lang === "ar" ? "ar_EG" : "en_US",
      alternateLocale: lang === "ar" ? "en_US" : "ar_EG",
      type: "website",
      images: [
        "https://wsrv.nl/?url=https%3A%2F%2Fdashboard.twista.eg%2Fstorage%2Fapp%2Fpublic%2Fstore%2F2026-09-28-6abab666172a9.webp&w=1200&output=webp&q=80"
      ]
    },
    manifest: "/manifest.webmanifest",
    applicationName: lang === "en" ? "KFC Sharm El Sheikh" : "كنتاكي شرم الشيخ",
    appleWebApp: {
      capable: true,
      title: lang === "en" ? "KFC" : "كنتاكي",
      statusBarStyle: "default"
    },
    icons: {
      icon: [
        { url: "/icons/192.png", sizes: "192x192", type: "image/png" },
        { url: "/icons/512.png", sizes: "512x512", type: "image/png" }
      ],
      apple: [{ url: "/icons/apple-touch.png", sizes: "180x180", type: "image/png" }]
    },
    other: { "og:see_also": `${SITE}/${other}` }
  };
}

export default async function LangLayout({ children, params }) {
  const { lang } = await params;
  const rtl = lang !== "en";
  return (
    <html lang={lang === "en" ? "en" : "ar"} dir={rtl ? "rtl" : "ltr"} className={plex.variable}>
      <body>
        {children}
        <TabBar lang={lang} />
        <Pwa lang={lang} />
      </body>
    </html>
  );
}

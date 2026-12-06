import Link from "next/link";
import menu from "../../../lib/menu-data.json";
import { categories } from "../../../lib/catalog";

const SITE = "https://kfc.twista.eg";
const CAT = { sides: 31, salad: 32, sandwiches: 105, meals: 119, sauce: 129, drinks: 208 };

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const ar = lang !== "en";
  const title = ar ? "منيو كنتاكي شرم الشيخ كامل بالأسعار | KFC" : "Full KFC Sharm El Sheikh menu with prices | KFC";
  const description = ar
    ? "منيو كنتاكي شرم الشيخ كامل: وجبات، ساندويتشات، أطباق، سلطات، صوصات ومشروبات بأسعارها. اطلب أونلاين من Twista."
    : "The full KFC Sharm El Sheikh menu: meals, sandwiches, sides, salads, sauces and drinks with prices. Order online with Twista.";
  return {
    title,
    description,
    alternates: { canonical: `${SITE}/${ar ? "ar" : "en"}/menu`, languages: { ar: `${SITE}/ar/menu`, en: `${SITE}/en/menu` } },
    openGraph: { title, description, url: `${SITE}/${ar ? "ar" : "en"}/menu` }
  };
}

export default async function Page({ params }) {
  const { lang: raw } = await params;
  const lang = raw === "en" ? "en" : "ar";
  const ar = lang === "ar";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Menu",
    name: ar ? "منيو كنتاكي شرم الشيخ" : "KFC Sharm El Sheikh menu",
    inLanguage: lang,
    hasMenuSection: categories.map((c) => ({
      "@type": "MenuSection",
      name: ar ? c.ar : c.en,
      url: `${SITE}/${lang}/menu/${c.slug}`
    }))
  };

  return (
    <main className="sh">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="sh-head">
        <Link href={`/${lang}`} className="sh-back" aria-label={ar ? "رجوع" : "Back"}>←</Link>
        <b>{ar ? "المنيو" : "Menu"}</b>
        <span className="sh-count">{menu.length} {ar ? "صنف" : "items"}</span>
      </header>

      <div className="ip-groups">
        {categories.map((c) => {
          const list = menu.filter((i) => i.cat === CAT[c.slug]);
          return (
            <Link key={c.slug} className="ip-cat" href={`/${lang}/menu/${c.slug}`}>
              <span>
                <b>{ar ? c.ar : c.en}</b>
                <em>{list.length} {ar ? "صنف" : "items"}</em>
              </span>
              <span className="ip-cat-n">{ar ? "من" : "from"} {Math.min(...list.map((i) => i.price))} {ar ? "ج.م" : "EGP"}</span>
            </Link>
          );
        })}
      </div>

      <p className="ip-note">
        {ar
          ? "الأسعار من منيو كنتاكي شرم الشيخ على Twista. الطلب والتوصيل عبر تطبيق Twista."
          : "Prices from the KFC Sharm El Sheikh menu on Twista. Ordering and delivery happen in the Twista app."}
      </p>
    </main>
  );
}

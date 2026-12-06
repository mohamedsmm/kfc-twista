export default function sitemap() {
  const base = "https://kfc.twista.eg";
  const lastModified = new Date();
  return ["ar", "en"].map((lang) => ({
    url: `${base}/${lang}`,
    lastModified,
    changeFrequency: "weekly",
    priority: lang === "ar" ? 1 : 0.9,
    alternates: {
      languages: { ar: `${base}/ar`, en: `${base}/en` }
    }
  }));
}

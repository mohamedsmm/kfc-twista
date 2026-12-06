export default function robots() {
  const base = "https://kfc.twista.eg";
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${base}/sitemap.xml`,
    host: base
  };
}

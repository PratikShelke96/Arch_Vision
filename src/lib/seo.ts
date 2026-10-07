export const seo = (title: string, description: string) => ({
  meta: [
    { title: `${title} · PlanForge` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · PlanForge` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});

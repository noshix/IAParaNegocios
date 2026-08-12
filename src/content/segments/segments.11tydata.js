export default {
  layout: "layouts/segment.njk",
  ogType: "website",
  schemaType: "WebPage",
  noindex: true,
  eleventyComputed: {
    title: (data) => data.segment.heading,
    seoTitle: (data) => data.segment.seoTitle,
    description: (data) => data.segment.description,
    canonical: (data) => `${data.site.url}${data.segment.publicUrl}`,
    publicUrl: (data) => data.segment.publicUrl,
    permalink: (data) => `${data.segment.publicUrl}.html`,
    breadcrumbs: (data) => [
      { name: "Início", url: "/" },
      { name: "IA por negócio", url: "/ia-para-negocios" },
      { name: data.segment.name, url: data.segment.publicUrl, current: true }
    ]
  }
};

export default {
  layout: "layouts/category.njk",
  ogType: "website",
  schemaType: "WebPage",
  noindex: false,
  eleventyComputed: {
    title: (data) => data.categoryPage.title,
    seoTitle: (data) => data.categoryPage.seoTitle,
    description: (data) => data.categoryPage.description,
    publicUrl: (data) => data.categoryPage.publicUrl,
    canonical: (data) => `${data.site.url}${data.categoryPage.publicUrl}`,
    permalink: (data) => `${data.categoryPage.publicUrl}.html`,
    breadcrumbs: (data) => [
      { name: "Início", url: "/" },
      {
        name: data.categoryPage.breadcrumbName ?? data.categoryPage.name,
        url: data.categoryPage.publicUrl,
        current: true
      }
    ]
  }
};

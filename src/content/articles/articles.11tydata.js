const REQUIRED_FIELDS = [
  "id",
  "title",
  "description",
  "slug",
  "category",
  "author",
  "status",
  "tags",
  "excerpt",
  "featured",
  "noindex"
];

export default {
  layout: "layouts/article.njk",
  ogType: "article",
  schemaType: "Article",
  eleventyComputed: {
    publicUrl: (data) => `/artigos/${data.slug}`,
    canonical: (data) => `${data.site.url}/artigos/${data.slug}`,
    permalink: (data) => `/artigos/${data.slug}.html`,
    breadcrumbs: (data) => {
      const category = data.categories[data.category];
      const items = [
        { name: "Início", url: "/" },
        { name: "Conteúdo", url: "/comece-aqui" }
      ];
      if (category.publicUrl !== "/comece-aqui") {
        items.push({ name: category.breadcrumbName ?? category.name, url: category.publicUrl });
      }
      items.push({ name: data.breadcrumbTitle ?? data.title, url: `/artigos/${data.slug}`, current: true });
      return items;
    }
  },
  eleventyDataSchema(data) {
    const missing = REQUIRED_FIELDS.filter((field) => data[field] === undefined || data[field] === null || data[field] === "");
    if (missing.length) {
      throw new Error(`Metadados obrigatórios ausentes em ${data.page.inputPath}: ${missing.join(", ")}`);
    }
    if (!Array.isArray(data.tags)) {
      throw new Error(`tags deve ser uma lista em ${data.page.inputPath}`);
    }
    if (data.listings !== undefined && !Array.isArray(data.listings)) {
      throw new Error(`listings deve ser uma lista em ${data.page.inputPath}`);
    }
    if (data.legacyOrder !== undefined && (!Number.isInteger(data.legacyOrder) || data.legacyOrder < 1)) {
      throw new Error(`legacyOrder deve ser um inteiro positivo em ${data.page.inputPath}`);
    }
    if (!data.authors[data.author]) {
      throw new Error(`Autor inexistente em ${data.page.inputPath}: ${data.author}`);
    }
    if (!data.categories[data.category]) {
      throw new Error(`Categoria inexistente em ${data.page.inputPath}: ${data.category}`);
    }
    for (const listing of data.listings ?? []) {
      if (!data.categories[listing]) {
        throw new Error(`Listagem inexistente em ${data.page.inputPath}: ${listing}`);
      }
    }
    if (data.status === "legacy-undated" && (data.datePublished || data.dateModified)) {
      throw new Error(`Conteúdo legacy-undated não pode declarar datas em ${data.page.inputPath}`);
    }
    if (data.status === "legacy-undated" && !Number.isInteger(data.legacyOrder)) {
      throw new Error(`Conteúdo legacy-undated deve declarar legacyOrder em ${data.page.inputPath}`);
    }
    if (data.image) {
      if (!data.image.startsWith("/assets/images/articles/") || data.image.includes("..")) {
        throw new Error(`image deve apontar para /assets/images/articles/ em ${data.page.inputPath}`);
      }
      if (data.imageAlt === undefined) {
        throw new Error(`imageAlt deve declarar intenção editorial em ${data.page.inputPath}`);
      }
      if (!data.imageAlt && data.imageDecorative !== true) {
        throw new Error(`imageAlt vazio exige imageDecorative: true em ${data.page.inputPath}`);
      }
      if (data.imageAlt && data.imageDecorative === true) {
        throw new Error(`Imagem decorativa deve usar imageAlt vazio em ${data.page.inputPath}`);
      }
    } else if (data.imageAlt !== undefined || data.imageDecorative !== undefined) {
      throw new Error(`imageAlt/imageDecorative não podem existir sem image em ${data.page.inputPath}`);
    }
    if (data.ogImage && (!data.ogImage.startsWith("/assets/images/og/") || data.ogImage.includes(".."))) {
      throw new Error(`ogImage deve apontar para /assets/images/og/ em ${data.page.inputPath}`);
    }
  }
};

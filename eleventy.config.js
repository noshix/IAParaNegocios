import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";

const articleGlob = "src/content/articles/*.md";

function publishedTimestamp(item) {
  if (!item.data.datePublished) return null;
  const timestamp = item.data.datePublished instanceof Date
    ? item.data.datePublished.getTime()
    : Date.parse(item.data.datePublished);
  return Number.isFinite(timestamp) ? timestamp : null;
}

function sortArticles(items) {
  return [...items].sort((left, right) => {
    const leftPublished = publishedTimestamp(left);
    const rightPublished = publishedTimestamp(right);

    if (leftPublished !== null && rightPublished !== null) return rightPublished - leftPublished;
    if (leftPublished !== null) return -1;
    if (rightPublished !== null) return 1;

    const leftOrder = Number.isInteger(left.data.legacyOrder) ? left.data.legacyOrder : Number.MAX_SAFE_INTEGER;
    const rightOrder = Number.isInteger(right.data.legacyOrder) ? right.data.legacyOrder : Number.MAX_SAFE_INTEGER;
    const orderDifference = leftOrder - rightOrder;
    if (orderDifference !== 0) return orderDifference;
    return left.data.title.localeCompare(right.data.title, "pt-BR");
  });
}

function articles(collectionApi) {
  return sortArticles(collectionApi.getFilteredByGlob(articleGlob));
}

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ assets: "assets" });
  eleventyConfig.addPassthroughCopy({ "src/assets/images/og": "assets/images/og" });
  eleventyConfig.addPassthroughCopy("favicon.svg");

  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["avif", "webp"],
    widths: ["auto"],
    fixOrientation: true,
    htmlOptions: {
      imgAttributes: {
        loading: "lazy",
        decoding: "async"
      }
    }
  });

  eleventyConfig.addFilter("json", (value) => JSON.stringify(value));
  eleventyConfig.addFilter("findArticle", (items, id) => (
    (items ?? []).find((item) => item.data.id === id)
  ));
  eleventyConfig.addFilter("findById", (items, id) => (
    (items ?? []).find((item) => item.id === id)
  ));

  eleventyConfig.addCollection("articles", articles);
  eleventyConfig.addCollection("featuredArticles", (collectionApi) => (
    articles(collectionApi).filter((item) => item.data.featured)
  ));
  eleventyConfig.addCollection("articlesByCategory", (collectionApi) => {
    const grouped = {};

    for (const item of articles(collectionApi)) {
      const categoryIds = new Set([item.data.category, ...(item.data.listings ?? [])]);
      for (const categoryId of categoryIds) {
        grouped[categoryId] ??= [];
        grouped[categoryId].push(item);
      }
    }

    return grouped;
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data"
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk"
  };
}

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import Image from "@11ty/eleventy-img";

const root = process.cwd();
const requiredFrontMatter = [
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

const errors = [];

async function readJson(relativePath) {
  try {
    return JSON.parse(await readFile(path.join(root, relativePath), "utf8"));
  } catch (error) {
    errors.push(`${relativePath}: JSON inválido ou ilegível (${error.message})`);
    return null;
  }
}

async function findMarkdown(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await findMarkdown(fullPath));
    if (entry.isFile() && entry.name.endsWith(".md")) files.push(fullPath);
  }
  return files;
}

function parseFrontMatter(source, file) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    errors.push(`${file}: YAML front matter ausente`);
    return new Map();
  }

  const fields = new Map();
  for (const line of match[1].split(/\r?\n/)) {
    const field = line.match(/^([A-Za-z][\w-]*):(?:\s*(.*))?$/);
    if (field) fields.set(field[1], field[2] ?? "");
  }
  return fields;
}

function scalar(fields, key) {
  return (fields.get(key) ?? "").trim().replace(/^(["'])(.*)\1$/, "$2");
}

function findDuplicates(values) {
  return [...new Set(values.filter((value, index) => values.indexOf(value) !== index))];
}

function visitUrls(value, label) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => visitUrls(item, `${label}[${index}]`));
    return;
  }
  if (!value || typeof value !== "object") return;
  for (const [key, item] of Object.entries(value)) {
    if ((key === "url" || key.endsWith("Url")) && typeof item === "string" && item.includes(".html")) {
      errors.push(`${label}.${key}: link público contém .html (${item})`);
    }
    visitUrls(item, `${label}.${key}`);
  }
}

const [site, authors, categories, navigation, routes, segments, imageConfig, home] = await Promise.all([
  readJson("src/_data/site.json"),
  readJson("src/_data/authors.json"),
  readJson("src/_data/categories.json"),
  readJson("src/_data/navigation.json"),
  readJson("src/_data/routes.json"),
  readJson("src/_data/segments.json"),
  readJson("src/_data/images.json"),
  readJson("src/_data/home.json")
]);

if (imageConfig) {
  if (JSON.stringify(imageConfig.formats) !== JSON.stringify(["avif", "webp"])) {
    errors.push("images.json: formatos devem permanecer AVIF + WebP nesta etapa");
  }
  const requiredPresets = ["hero", "feature", "homeLead", "card", "compact", "homeCompact", "articleBody"];
  for (const presetName of requiredPresets) {
    const preset = imageConfig.presets?.[presetName];
    if (!preset) {
      errors.push(`images.json: preset ausente (${presetName})`);
      continue;
    }
    if (!Array.isArray(preset.widths) || preset.widths.length < 2 || preset.widths.some((width) => !Number.isInteger(width) || width < 1)) {
      errors.push(`images.json: widths inválidas em ${presetName}`);
    }
    if (!preset.sizes || !preset.aspectRatio || !["cover", "contain"].includes(preset.fit)) {
      errors.push(`images.json: contrato incompleto em ${presetName}`);
    }
  }
}

if (site) {
  for (const field of ["name", "url", "domain", "slogan", "email", "whatsapp"]) {
    if (!site[field]) errors.push(`site.json: campo obrigatório ausente (${field})`);
  }
  if (site.url !== "https://iaparanegocios.shop") {
    errors.push(`site.json: domínio canônico inesperado (${site.url})`);
  }
}

if (navigation) visitUrls(navigation, "navigation.json");
if (categories) visitUrls(categories, "categories.json");
if (segments) visitUrls(segments, "segments.json");
if (home) visitUrls(home, "home.json");

const categoryEntries = Object.entries(categories ?? {});
const categoryIds = categoryEntries.map(([, category]) => category.id).filter(Boolean);
const categoryUrls = categoryEntries.map(([, category]) => category.publicUrl).filter(Boolean);

for (const duplicate of findDuplicates(categoryIds)) errors.push(`categories.json: categoria duplicada (${duplicate})`);
for (const duplicate of findDuplicates(categoryUrls)) errors.push(`categories.json: URL de categoria duplicada (${duplicate})`);

for (const [key, category] of categoryEntries) {
  for (const field of ["id", "name", "title", "seoTitle", "description", "kicker", "publicUrl"]) {
    if (!category[field]) errors.push(`categories.json: ${key} sem campo obrigatório (${field})`);
  }
  if (category.id !== key) errors.push(`categories.json: chave ${key} diverge do id (${category.id})`);
  if (category.publicUrl && (category.publicUrl.includes(".html") || !category.publicUrl.startsWith("/") || category.publicUrl.endsWith("/"))) {
    errors.push(`categories.json: URL pública inválida em ${key} (${category.publicUrl})`);
  }
  if (category.supportingCards !== undefined && !Array.isArray(category.supportingCards)) {
    errors.push(`categories.json: supportingCards deve ser uma lista em ${key}`);
  }
  for (const [index, card] of (category.supportingCards ?? []).entries()) {
    for (const field of ["icon", "title", "description", "publicUrl"]) {
      if (!card[field]) errors.push(`categories.json: card ${index + 1} de ${key} sem ${field}`);
    }
  }
  if (category.cta && (!category.cta.title || !category.cta.description)) {
    errors.push(`categories.json: CTA incompleto em ${key}`);
  }
}

if (routes) {
  const publicUrls = routes.map((route) => route.publicUrl).filter(Boolean);
  const outputFiles = routes.map((route) => route.outputFile);
  for (const duplicate of findDuplicates(publicUrls)) errors.push(`routes.json: rota duplicada (${duplicate})`);
  for (const duplicate of findDuplicates(outputFiles)) errors.push(`routes.json: arquivo de saída duplicado (${duplicate})`);

  for (const route of routes) {
    if (route.publicUrl?.includes(".html")) errors.push(`routes.json: URL pública contém .html (${route.publicUrl})`);
    if (route.publicUrl && route.publicUrl !== "/" && route.publicUrl.endsWith("/")) {
      errors.push(`routes.json: URL pública termina com barra (${route.publicUrl})`);
    }
    if (!route.outputFile?.endsWith(".html")) errors.push(`routes.json: outputFile inválido (${route.outputFile})`);

    let expectedSource = path.join(root, route.outputFile);
    if (route.source === "eleventy" && route.type === "article") {
      expectedSource = path.join(root, "src", "content", "articles", `${path.basename(route.outputFile, ".html")}.md`);
    } else if (route.source === "eleventy" && categoryUrls.includes(route.publicUrl)) {
      expectedSource = path.join(root, "src", "content", "categories", "categories.njk");
    } else if (route.source === "eleventy" && route.type === "segment") {
      expectedSource = path.join(root, "src", "content", "segments", "segments.njk");
    } else if (route.source === "eleventy") {
      const pageName = route.publicUrl === "/"
        ? "index"
        : route.publicUrl
          ? path.basename(route.publicUrl)
          : path.basename(route.outputFile, ".html");
      expectedSource = path.join(root, "src", "content", "pages", `${pageName}.njk`);
    }
    try {
      await readFile(expectedSource);
    } catch {
      errors.push(`routes.json: fonte ${route.source} ausente para ${route.publicUrl ?? route.outputFile}`);
    }
  }
}

if (navigation && routes && categories) {
  const knownRouteUrls = new Set(routes.map((route) => route.publicUrl).filter(Boolean));
  const primaryIds = (navigation.primary ?? []).map((item) => item.id);
  const utilityIds = (navigation.utility ?? []).map((item) => item.id);

  if (!Array.isArray(navigation.primary) || !navigation.primary.length) {
    errors.push("navigation.json: navegação principal ausente");
  }
  if (!Array.isArray(navigation.topics) || !navigation.topics.length) {
    errors.push("navigation.json: barra temática ausente");
  }
  if (!Array.isArray(navigation.mobileGroups) || !navigation.mobileGroups.length) {
    errors.push("navigation.json: grupos mobile ausentes");
  }
  if (!Array.isArray(navigation.footerGroups) || !navigation.footerGroups.length) {
    errors.push("navigation.json: grupos do footer ausentes");
  }

  for (const duplicate of findDuplicates(primaryIds)) errors.push(`navigation.json: item principal duplicado (${duplicate})`);
  for (const duplicate of findDuplicates(utilityIds)) errors.push(`navigation.json: item utilitário duplicado (${duplicate})`);
  for (const duplicate of findDuplicates(navigation.topics ?? [])) errors.push(`navigation.json: assunto duplicado (${duplicate})`);

  for (const item of navigation.primary ?? []) {
    if (!item.id || !item.label || (!item.url && !item.categoryId)) {
      errors.push(`navigation.json: item principal incompleto (${item.id ?? "sem id"})`);
      continue;
    }
    if (item.categoryId && !categories[item.categoryId]) {
      errors.push(`navigation.json: categoria inexistente no item ${item.id} (${item.categoryId})`);
      continue;
    }
    const itemUrl = item.url ?? categories[item.categoryId].publicUrl;
    if (!knownRouteUrls.has(itemUrl)) errors.push(`navigation.json: item ${item.id} aponta para rota inexistente (${itemUrl})`);
  }

  for (const topicId of navigation.topics ?? []) {
    if (!categories[topicId]) errors.push(`navigation.json: assunto inexistente (${topicId})`);
  }

  if (!navigation.cta?.id || !navigation.cta?.label || !knownRouteUrls.has(navigation.cta?.url)) {
    errors.push("navigation.json: CTA de contato ausente ou inválido");
  }

  for (const item of navigation.utility ?? []) {
    if (!item.id || !item.label || !knownRouteUrls.has(item.url)) {
      errors.push(`navigation.json: item utilitário inválido (${item.id ?? "sem id"})`);
    }
  }

  for (const group of [...(navigation.mobileGroups ?? []), ...(navigation.footerGroups ?? [])]) {
    if (!group.id || !group.heading) errors.push("navigation.json: grupo sem id ou heading");
    for (const duplicate of findDuplicates(group.primaryIds ?? [])) {
      errors.push(`navigation.json: referência principal duplicada em ${group.id} (${duplicate})`);
    }
    for (const duplicate of findDuplicates(group.utilityIds ?? [])) {
      errors.push(`navigation.json: referência utilitária duplicada em ${group.id} (${duplicate})`);
    }
    for (const itemId of group.primaryIds ?? []) {
      if (!primaryIds.includes(itemId)) errors.push(`navigation.json: referência principal inexistente em ${group.id} (${itemId})`);
    }
    for (const itemId of group.utilityIds ?? []) {
      if (!utilityIds.includes(itemId)) errors.push(`navigation.json: referência utilitária inexistente em ${group.id} (${itemId})`);
    }
  }
}

const segmentIds = (segments ?? []).map((segment) => segment.id);
const segmentUrls = (segments ?? []).map((segment) => segment.publicUrl);
for (const duplicate of findDuplicates(segmentIds)) errors.push(`segments.json: segmento duplicado (${duplicate})`);
for (const duplicate of findDuplicates(segmentUrls)) errors.push(`segments.json: URL duplicada (${duplicate})`);
for (const [index, segment] of (segments ?? []).entries()) {
  for (const field of ["id", "name", "heading", "seoTitle", "description", "icon", "publicUrl", "cards", "ctaTitle"]) {
    if (!segment[field]) errors.push(`segments.json: segmento ${index + 1} sem ${field}`);
  }
  if (!Array.isArray(segment.cards) || segment.cards.length !== 3) {
    errors.push(`segments.json: ${segment.id} deve preservar três cards`);
  }
  for (const [cardIndex, card] of (segment.cards ?? []).entries()) {
    for (const field of ["icon", "title", "description"]) {
      if (!card[field]) errors.push(`segments.json: card ${cardIndex + 1} de ${segment.id} sem ${field}`);
    }
  }
  const route = routes?.find((item) => item.publicUrl === segment.publicUrl);
  if (!route || route.source !== "eleventy" || route.type !== "segment" || route.indexable) {
    errors.push(`segments.json: rota Eleventy noindex ausente para ${segment.id}`);
  }
}

for (const [key, category] of categoryEntries) {
  const route = routes?.find((item) => item.publicUrl === category.publicUrl);
  if (!route || route.source !== "eleventy" || !["category", "hub"].includes(route.type)) {
    errors.push(`categories.json: rota Eleventy ausente para ${key} (${category.publicUrl})`);
  }
  const expectedOutput = `${category.publicUrl.slice(1)}.html`;
  if (route && route.outputFile !== expectedOutput) {
    errors.push(`categories.json: output divergente em ${key} (${route.outputFile})`);
  }
  for (const card of category.supportingCards ?? []) {
    if (!routes?.some((item) => item.publicUrl === card.publicUrl)) {
      errors.push(`categories.json: card de ${key} aponta para rota inexistente (${card.publicUrl})`);
    }
  }
}

const markdownDirectory = path.join(root, "src", "content");
const markdownFiles = await findMarkdown(markdownDirectory);
const ids = [];
const slugs = [];
const articles = [];

for (const absoluteFile of markdownFiles) {
  const file = path.relative(root, absoluteFile).replaceAll("\\", "/");
  const source = await readFile(absoluteFile, "utf8");
  const fields = parseFrontMatter(source, file);

  for (const field of requiredFrontMatter) {
    if (!fields.has(field)) errors.push(`${file}: front matter obrigatório ausente (${field})`);
  }

  for (const field of requiredFrontMatter.filter((item) => !["tags", "featured", "noindex"].includes(item))) {
    if (fields.has(field) && !scalar(fields, field)) errors.push(`${file}: front matter obrigatório vazio (${field})`);
  }

  const id = scalar(fields, "id");
  const slug = scalar(fields, "slug");
  const author = scalar(fields, "author");
  const category = scalar(fields, "category");
  const status = scalar(fields, "status");
  const legacyOrderValue = scalar(fields, "legacyOrder");
  const legacyOrder = Number(legacyOrderValue);
  const listingsValue = scalar(fields, "listings");
  const image = scalar(fields, "image");
  const imageAlt = scalar(fields, "imageAlt");
  const imageDecorative = scalar(fields, "imageDecorative") === "true";
  const ogImage = scalar(fields, "ogImage");
  let listings = [];

  if (listingsValue) {
    if (!/^\[[^\]]*\]$/.test(listingsValue)) {
      errors.push(`${file}: listings deve usar uma lista YAML inline`);
    } else {
      listings = listingsValue.slice(1, -1).split(",").map((item) => item.trim()).filter(Boolean);
    }
  }

  if (id) ids.push(id);
  if (slug) slugs.push(slug);
  if (author && !authors?.[author]) errors.push(`${file}: autor inexistente (${author})`);
  if (category && !categories?.[category]) errors.push(`${file}: categoria inexistente (${category})`);
  for (const listing of listings) {
    if (!categories?.[listing]) errors.push(`${file}: listagem inexistente (${listing})`);
  }
  if (findDuplicates(listings).length) errors.push(`${file}: listagem repetida (${findDuplicates(listings).join(", ")})`);
  if (listings.includes(category)) errors.push(`${file}: categoria principal repetida em listings (${category})`);
  if (fields.has("canonical")) errors.push(`${file}: canonical deve ser calculado, não declarado no Markdown`);
  if (slug.includes(".html") || slug.includes("/")) errors.push(`${file}: slug inválido (${slug})`);

  if (image) {
    if (!image.startsWith("/assets/images/articles/") || image.includes("..")) {
      errors.push(`${file}: image deve apontar para /assets/images/articles/ (${image})`);
    }
    try {
      await readFile(path.join(root, "src", image.slice(1)));
    } catch {
      errors.push(`${file}: image inexistente (${image})`);
    }
    if (!fields.has("imageAlt")) errors.push(`${file}: imageAlt deve declarar intenção editorial quando image existir`);
    if (!imageAlt && !imageDecorative) errors.push(`${file}: imageAlt vazio exige imageDecorative: true`);
    if (imageAlt && imageDecorative) errors.push(`${file}: imagem decorativa deve usar imageAlt vazio`);
    if (/^(?:imagem (?:sobre ia|ilustrativa)|ilustra[cç][aã]o)$/i.test(imageAlt)) {
      errors.push(`${file}: imageAlt genérico (${imageAlt})`);
    }
  } else {
    if (fields.has("imageAlt")) errors.push(`${file}: imageAlt declarado sem image`);
    if (fields.has("imageDecorative")) errors.push(`${file}: imageDecorative declarado sem image`);
  }

  if (ogImage) {
    if (!ogImage.startsWith("/assets/images/og/") || ogImage.includes("..") || !/\.(?:jpe?g|png|webp)$/i.test(ogImage)) {
      errors.push(`${file}: ogImage deve ser raster público em /assets/images/og/ (${ogImage})`);
    }
    const ogSource = path.join(root, "src", ogImage.slice(1));
    try {
      const metadata = await Image(ogSource, { statsOnly: true, widths: ["auto"], formats: ["auto"] });
      const output = Object.values(metadata).flat()[0];
      if (output?.width !== 1200 || output?.height !== 630) {
        errors.push(`${file}: ogImage deve possuir 1200x630 (${output?.width ?? "?"}x${output?.height ?? "?"})`);
      }
    } catch {
      errors.push(`${file}: ogImage inexistente ou ilegível (${ogImage})`);
    }
    if (!imageAlt || imageDecorative) errors.push(`${file}: ogImage exige imageAlt informativo`);
  }

  const frontMatterBlock = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  if (!/^tags:\s*\r?\n(?:\s+-\s+.+\r?\n?)+/m.test(`${frontMatterBlock}\n`)) {
    errors.push(`${file}: tags deve conter ao menos um item YAML`);
  }
  if (status === "legacy-undated" && (/^datePublished:/m.test(frontMatterBlock) || /^dateModified:/m.test(frontMatterBlock))) {
    errors.push(`${file}: legacy-undated não pode declarar datePublished/dateModified`);
  }
  if (status === "legacy-undated" && (!Number.isInteger(legacyOrder) || legacyOrder < 1)) {
    errors.push(`${file}: legacy-undated deve declarar legacyOrder inteiro positivo`);
  }
  if (legacyOrderValue && (!Number.isInteger(legacyOrder) || legacyOrder < 1)) {
    errors.push(`${file}: legacyOrder inválido (${legacyOrderValue})`);
  }

  const publicUrl = `/artigos/${slug}`;
  const route = routes?.find((item) => item.publicUrl === publicUrl);
  if (!route || route.source !== "eleventy") errors.push(`${file}: rota Eleventy não registrada (${publicUrl})`);

  articles.push({ id, file, category, listings, legacyOrder });
}

for (const duplicate of findDuplicates(ids)) errors.push(`Conteúdo com id duplicado (${duplicate})`);
for (const duplicate of findDuplicates(slugs)) errors.push(`Conteúdo com slug duplicado (${duplicate})`);

if (home) {
  const requiredHomeFields = ["featuredArticleId", "secondaryArticleIds", "practicalArticleIds", "starterArticleIds"];
  for (const field of requiredHomeFields) {
    if (home[field] === undefined || home[field] === null || home[field] === "") {
      errors.push(`home.json: configuração obrigatória ausente (${field})`);
    }
  }
  for (const field of ["secondaryArticleIds", "practicalArticleIds", "starterArticleIds"]) {
    if (!Array.isArray(home[field]) || !home[field].length) {
      errors.push(`home.json: ${field} deve ser uma lista não vazia`);
    }
  }
  const expectedSelectionCounts = {
    secondaryArticleIds: 2,
    practicalArticleIds: 2,
    starterArticleIds: 1
  };
  for (const [field, count] of Object.entries(expectedSelectionCounts)) {
    if (Array.isArray(home[field]) && home[field].length !== count) {
      errors.push(`home.json: ${field} deve selecionar ${count} artigo(s)`);
    }
  }

  const selectedIds = [
    home.featuredArticleId,
    ...(home.secondaryArticleIds ?? []),
    ...(home.practicalArticleIds ?? []),
    ...(home.starterArticleIds ?? [])
  ].filter(Boolean);
  for (const duplicate of findDuplicates(selectedIds)) {
    errors.push(`home.json: artigo repetido na composição editorial (${duplicate})`);
  }
  for (const articleId of selectedIds) {
    if (!articles.some((article) => article.id === articleId)) {
      errors.push(`home.json: artigo inexistente (${articleId})`);
    }
  }
  if (selectedIds.length !== 6) {
    errors.push("home.json: a composição atual deve selecionar seis artigos");
  }
}

for (const [categoryId] of categoryEntries) {
  const listedArticles = articles.filter((article) => article.category === categoryId || article.listings.includes(categoryId));
  for (const duplicate of findDuplicates(listedArticles.map((article) => article.id))) {
    errors.push(`Listagem ${categoryId}: artigo duplicado (${duplicate})`);
  }
  for (const duplicate of findDuplicates(listedArticles.map((article) => article.legacyOrder))) {
    errors.push(`Listagem ${categoryId}: legacyOrder duplicado (${duplicate})`);
  }
}

if (errors.length) {
  console.error(`Validação de conteúdo falhou com ${errors.length} erro(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`Conteúdo válido: ${markdownFiles.length} artigo(s), ${categoryEntries.length} categoria(s), ${segments.length} segmento(s), ${routes.length} rota(s) e zero duplicações.`);

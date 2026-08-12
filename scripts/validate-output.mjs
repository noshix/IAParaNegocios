import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const siteUrl = "https://iaparanegocios.shop";
const errors = [];

function pageError(publicUrl, message) {
  errors.push(`${publicUrl}: ${message}`);
}

function decodeHtml(value) {
  const named = { amp: "&", quot: "\"", apos: "'", lt: "<", gt: ">", nbsp: " " };
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&([a-z]+);/gi, (entity, name) => named[name] ?? entity);
}

function plainText(value) {
  return decodeHtml(value)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function attribute(tag, name) {
  return tag.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, "i"))?.[1] ?? null;
}

function title(html) {
  return plainText(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
}

function meta(html, key, value) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if (attribute(tag, key) === value) return attribute(tag, "content");
  }
  return null;
}

function canonical(html) {
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    if (attribute(tag, "rel") === "canonical") return attribute(tag, "href");
  }
  return null;
}

function headings(html) {
  return [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)]
    .map((match) => `h${match[1]}:${plainText(match[2])}`);
}

function articleText(html) {
  return plainText(html.match(/<article\b[^>]*class=["'][^"']*\bprose\b[^"']*["'][^>]*>([\s\S]*?)<\/article>/i)?.[1] ?? "");
}

function mainText(html) {
  return plainText(html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "");
}

function parseJsonLd(html, publicUrl, source) {
  return [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match, index) => {
      try {
        return JSON.parse(match[1]);
      } catch (error) {
        pageError(publicUrl, `JSON-LD ${index + 1} inválido em ${source}: ${error.message}`);
        return null;
      }
    })
    .filter(Boolean);
}

function normalizeHref(href, publicUrl) {
  if (!href || /^javascript:/i.test(href)) return null;
  if (/^(?:mailto:|tel:)/i.test(href)) return href;
  const resolved = new URL(href, `${siteUrl}${publicUrl}`);
  if (resolved.origin !== siteUrl) return resolved.href;
  const pathname = resolved.pathname.replace(/\/index(?:\.html)?$/, "/").replace(/\.html$/, "");
  return `${pathname}${resolved.search}${resolved.hash}`;
}

function linkDetails(html, publicUrl, kind) {
  return (html.match(/<a\b[^>]*>/gi) ?? [])
    .map((tag) => {
      const href = attribute(tag, "href");
      if (!href) return null;
      const normalized = normalizeHref(href, publicUrl);
      const isInternal = normalized?.startsWith("/");
      if ((kind === "internal" && !isInternal) || (kind === "external" && isInternal)) return null;
      return {
        href: normalized,
        rel: attribute(tag, "rel"),
        target: attribute(tag, "target")
      };
    })
    .filter(Boolean)
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
}

function breadcrumb(html, publicUrl) {
  const nav = html.match(/<nav\b[^>]*aria-label=["']Breadcrumb["'][^>]*>([\s\S]*?)<\/nav>/i)?.[1] ?? "";
  return [...nav.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((match) => {
    const linkTag = match[1].match(/<a\b[^>]*>/i)?.[0];
    return {
      label: plainText(match[1]),
      url: linkTag ? normalizeHref(attribute(linkTag, "href"), publicUrl) : null
    };
  });
}

function ctas(html, publicUrl) {
  return [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)]
    .map((match) => {
      const tag = `<a${match[1]}>`;
      const classes = (attribute(tag, "class") ?? "").split(/\s+/).filter(Boolean);
      if (!classes.includes("btn")) return null;
      return {
        classes: classes.sort(),
        href: normalizeHref(attribute(tag, "href"), publicUrl),
        text: plainText(match[2])
      };
    })
    .filter(Boolean);
}

function formDetails(html) {
  const form = html.match(/<form\b[^>]*id=["']contactForm["'][^>]*>([\s\S]*?)<\/form>/i);
  if (!form) return null;
  const controls = [...form[1].matchAll(/<(input|select|textarea)\b[^>]*>/gi)].map((match) => {
    const tag = match[0];
    return {
      tag: match[1].toLowerCase(),
      id: attribute(tag, "id"),
      name: attribute(tag, "name"),
      type: attribute(tag, "type"),
      required: /\srequired(?:\s|>|=)/i.test(`${tag} `),
      autocomplete: attribute(tag, "autocomplete"),
      inputmode: attribute(tag, "inputmode"),
      describedBy: attribute(tag, "aria-describedby")
    };
  });
  return {
    autocomplete: attribute(form[0].match(/<form\b[^>]*>/i)?.[0] ?? "", "autocomplete"),
    controls,
    labels: [...form[1].matchAll(/<label\b[^>]*for=["']([^"']+)["'][^>]*>/gi)].map((match) => match[1]),
    errors: [...form[1].matchAll(/<span\b[^>]*class=["'][^"']*\bfield-error\b[^"']*["'][^>]*id=["']([^"']+)["'][^>]*>/gi)].map((match) => match[1]),
    notice: /id=["']formNotice["'][^>]*role=["']status["'][^>]*aria-live=["']polite["']/i.test(form[1]),
    fallback: /id=["']formFallback["'][^>]*\shidden(?:\s|>)/i.test(`${form[1]} `)
  };
}

function socialMetadata(html) {
  return {
    ogType: meta(html, "property", "og:type"),
    ogTitle: meta(html, "property", "og:title"),
    ogDescription: meta(html, "property", "og:description"),
    ogUrl: meta(html, "property", "og:url"),
    twitterCard: meta(html, "name", "twitter:card"),
    twitterTitle: meta(html, "name", "twitter:title"),
    twitterDescription: meta(html, "name", "twitter:description")
  };
}

function cardDetails(html, publicUrl) {
  const matches = [];

  for (const match of html.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/gi)) {
    const openingTag = `<article${match[1]}>`;
    const classes = (attribute(openingTag, "class") ?? "").split(/\s+/).filter(Boolean);
    if (!classes.includes("card")) continue;
    const linkTag = match[2].match(/<a\b[^>]*class=["'][^"']*\bcard-link\b[^"']*["'][^>]*>/i)?.[0];
    matches.push({ index: match.index, tag: "article", openingTag, body: match[2], full: match[0], linkTag });
  }

  for (const match of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const openingTag = `<a${match[1]}>`;
    const classes = (attribute(openingTag, "class") ?? "").split(/\s+/).filter(Boolean);
    if (!classes.includes("card")) continue;
    matches.push({ index: match.index, tag: "a", openingTag, body: match[2], full: match[0], linkTag: openingTag });
  }

  return matches.sort((left, right) => left.index - right.index).map((card) => ({
    tag: card.tag,
    classes: (attribute(card.openingTag, "class") ?? "").split(/\s+/).filter(Boolean).sort(),
    title: plainText(card.body.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)?.[1] ?? ""),
    description: plainText(card.body.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? ""),
    url: normalizeHref(attribute(card.linkTag ?? "", "href"), publicUrl),
    structuralClasses: structureSignature(card.full).classes
  }));
}

function structureSignature(html) {
  const classes = {};
  for (const tag of html.match(/<[a-z][^>]*>/gi) ?? []) {
    for (const className of (attribute(tag, "class") ?? "").split(/\s+/).filter(Boolean)) {
      classes[className] = (classes[className] ?? 0) + 1;
    }
  }
  return {
    classes: Object.fromEntries(Object.entries(classes).sort(([a], [b]) => a.localeCompare(b))),
    elements: {
      article: (html.match(/<article\b/gi) ?? []).length,
      aside: (html.match(/<aside\b/gi) ?? []).length,
      footer: (html.match(/<footer\b/gi) ?? []).length,
      header: (html.match(/<header\b/gi) ?? []).length,
      main: (html.match(/<main\b/gi) ?? []).length
    }
  };
}

function essentialSchema(schemas, publicUrl, source) {
  const article = schemas.find((schema) => schema["@type"] === "Article");
  const breadcrumbList = schemas.find((schema) => schema["@type"] === "BreadcrumbList");
  if (!article) pageError(publicUrl, `Article schema ausente em ${source}`);
  if (!breadcrumbList) pageError(publicUrl, `BreadcrumbList schema ausente em ${source}`);
  return {
    article: article && {
      type: article["@type"],
      headline: article.headline,
      description: article.description,
      mainEntityOfPage: article.mainEntityOfPage,
      author: article.author,
      publisher: article.publisher
    },
    breadcrumb: breadcrumbList?.itemListElement
  };
}

function essentialCategorySchema(schemas, publicUrl, source) {
  const breadcrumbList = schemas.find((schema) => schema["@type"] === "BreadcrumbList");
  if (!breadcrumbList) pageError(publicUrl, `BreadcrumbList schema ausente em ${source}`);
  return breadcrumbList?.itemListElement;
}

function compare(publicUrl, label, legacyValue, generatedValue) {
  if (JSON.stringify(legacyValue) !== JSON.stringify(generatedValue)) {
    pageError(publicUrl, `${label} diverge do legado`);
  }
}

const routeData = JSON.parse(await readFile(path.join(root, "src", "_data", "routes.json"), "utf8"));
const duplicateRoutes = routeData.map((route) => route.publicUrl).filter(Boolean)
  .filter((route, index, all) => all.indexOf(route) !== index);
if (duplicateRoutes.length) errors.push(`Rota duplicada (${[...new Set(duplicateRoutes)].join(", ")})`);

const knownRoutes = new Set(routeData.map((route) => route.publicUrl).filter(Boolean));
const articleRoutes = routeData.filter((route) => route.type === "article" && route.source === "eleventy");
const categoryRoutes = routeData.filter((route) => ["category", "hub"].includes(route.type) && route.source === "eleventy");
const generatedArticleFiles = (await readdir(path.join(root, "_site", "artigos")))
  .filter((file) => file.endsWith(".html"))
  .sort();
const expectedArticleFiles = articleRoutes.map((route) => path.basename(route.outputFile)).sort();
if (JSON.stringify(generatedArticleFiles) !== JSON.stringify(expectedArticleFiles)) {
  errors.push(`Conjunto de artigos em _site diverge das rotas Eleventy: ${generatedArticleFiles.join(", ")}`);
}

const assetReferences = new Set();

function validateGeneratedPage(html, publicUrl) {
  const expectedCanonical = `${siteUrl}${publicUrl}`;
  const generatedCanonical = canonical(html);
  const h1Count = (html.match(/<h1\b/gi) ?? []).length;

  if (generatedCanonical !== expectedCanonical) pageError(publicUrl, `canonical incorreto (${generatedCanonical})`);
  if (generatedCanonical?.includes(".html")) pageError(publicUrl, "canonical contém .html");
  if (h1Count !== 1) pageError(publicUrl, `quantidade de H1 inválida (${h1Count})`);
  if (!title(html)) pageError(publicUrl, "title ausente");
  if (!meta(html, "name", "description")) pageError(publicUrl, "description ausente");

  for (const tag of html.match(/<a\b[^>]*>/gi) ?? []) {
    const href = attribute(tag, "href");
    if (!href || /^(?:mailto:|tel:|javascript:)/i.test(href)) continue;
    const resolved = new URL(href, `${siteUrl}${publicUrl}`);
    if (resolved.origin !== siteUrl) continue;
    if (resolved.pathname.endsWith(".html")) pageError(publicUrl, `link interno público contém .html (${href})`);
    if (href.startsWith("#")) continue;
    const pathname = resolved.pathname.replace(/\/index(?:\.html)?$/, "/").replace(/\.html$/, "");
    if (!knownRoutes.has(pathname)) pageError(publicUrl, `link interno aponta para rota não inventariada (${href})`);
    if (resolved.hash && pathname === publicUrl) {
      const id = decodeURIComponent(resolved.hash.slice(1)).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (!new RegExp(`\\bid=["']${id}["']`, "i").test(html)) {
        pageError(publicUrl, `âncora interna inexistente (${href})`);
      }
    }
  }

  for (const tag of html.match(/<(?:link|script|img)\b[^>]*>/gi) ?? []) {
    const reference = attribute(tag, "href") ?? attribute(tag, "src");
    if (reference?.startsWith("/assets/") || reference === "/favicon.svg") assetReferences.add(reference);
  }

  return generatedCanonical;
}

for (const route of articleRoutes) {
  const publicUrl = route.publicUrl;
  const outputPath = path.join(root, "_site", route.outputFile);
  const legacyPath = path.join(root, route.outputFile);
  let generated;
  let legacy;
  try {
    [generated, legacy] = await Promise.all([
      readFile(outputPath, "utf8"),
      readFile(legacyPath, "utf8")
    ]);
  } catch (error) {
    pageError(publicUrl, `arquivo gerado ou baseline ausente (${error.message})`);
    continue;
  }

  const generatedCanonical = validateGeneratedPage(generated, publicUrl);
  const generatedSchemas = parseJsonLd(generated, publicUrl, "gerado");
  const legacySchemas = parseJsonLd(legacy, publicUrl, "legado");
  const articleSchema = generatedSchemas.find((schema) => schema["@type"] === "Article");

  if (articleSchema?.datePublished || articleSchema?.dateModified) {
    pageError(publicUrl, "Article schema legacy-undated contém data editorial");
  }

  compare(publicUrl, "URL pública/canonical", canonical(legacy), generatedCanonical);
  compare(publicUrl, "title", title(legacy), title(generated));
  compare(publicUrl, "description", meta(legacy, "name", "description"), meta(generated, "name", "description"));
  compare(publicUrl, "robots", meta(legacy, "name", "robots"), meta(generated, "name", "robots"));
  compare(publicUrl, "H1 e headings", headings(legacy), headings(generated));
  compare(publicUrl, "texto principal", articleText(legacy), articleText(generated));
  compare(publicUrl, "links internos", linkDetails(legacy, publicUrl, "internal"), linkDetails(generated, publicUrl, "internal"));
  compare(publicUrl, "links externos", linkDetails(legacy, publicUrl, "external"), linkDetails(generated, publicUrl, "external"));
  compare(publicUrl, "breadcrumb HTML", breadcrumb(legacy, publicUrl), breadcrumb(generated, publicUrl));
  compare(publicUrl, "CTAs", ctas(legacy, publicUrl), ctas(generated, publicUrl));
  compare(publicUrl, "classes/estrutura", structureSignature(legacy), structureSignature(generated));
  compare(publicUrl, "JSON-LD essencial", essentialSchema(legacySchemas, publicUrl, "legado"), essentialSchema(generatedSchemas, publicUrl, "gerado"));
}

for (const route of categoryRoutes) {
  const publicUrl = route.publicUrl;
  const outputPath = path.join(root, "_site", route.outputFile);
  const legacyPath = path.join(root, route.outputFile);
  let generated;
  let legacy;

  try {
    [generated, legacy] = await Promise.all([
      readFile(outputPath, "utf8"),
      readFile(legacyPath, "utf8")
    ]);
  } catch (error) {
    pageError(publicUrl, `arquivo de categoria gerado ou baseline ausente (${error.message})`);
    continue;
  }

  const generatedCanonical = validateGeneratedPage(generated, publicUrl);
  const generatedSchemas = parseJsonLd(generated, publicUrl, "gerado");
  const legacySchemas = parseJsonLd(legacy, publicUrl, "legado");
  const generatedCards = cardDetails(generated, publicUrl);
  const legacyCards = cardDetails(legacy, publicUrl);
  const generatedArticleUrls = generatedCards.filter((card) => card.tag === "article").map((card) => card.url);

  for (const duplicate of generatedArticleUrls.filter((url, index, all) => all.indexOf(url) !== index)) {
    pageError(publicUrl, `artigo duplicado na listagem (${duplicate})`);
  }
  for (const card of generatedCards) {
    if (!card.url || !knownRoutes.has(card.url.split(/[?#]/)[0])) {
      pageError(publicUrl, `card aponta para rota inexistente (${card.url})`);
    }
  }

  compare(publicUrl, "URL pública/canonical", canonical(legacy), generatedCanonical);
  compare(publicUrl, "title", title(legacy), title(generated));
  compare(publicUrl, "description", meta(legacy, "name", "description"), meta(generated, "name", "description"));
  compare(publicUrl, "robots", meta(legacy, "name", "robots"), meta(generated, "name", "robots"));
  compare(publicUrl, "Open Graph/Twitter", socialMetadata(legacy), socialMetadata(generated));
  compare(publicUrl, "H1 e headings", headings(legacy), headings(generated));
  compare(publicUrl, "texto principal", mainText(legacy), mainText(generated));
  compare(publicUrl, "breadcrumb HTML", breadcrumb(legacy, publicUrl), breadcrumb(generated, publicUrl));
  compare(publicUrl, "cards", legacyCards, generatedCards);
  compare(publicUrl, "links internos", linkDetails(legacy, publicUrl, "internal"), linkDetails(generated, publicUrl, "internal"));
  compare(publicUrl, "links externos", linkDetails(legacy, publicUrl, "external"), linkDetails(generated, publicUrl, "external"));
  compare(publicUrl, "CTAs", ctas(legacy, publicUrl), ctas(generated, publicUrl));
  compare(publicUrl, "classes/estrutura", structureSignature(legacy), structureSignature(generated));
  compare(publicUrl, "JSON-LD essencial", essentialCategorySchema(legacySchemas, publicUrl, "legado"), essentialCategorySchema(generatedSchemas, publicUrl, "gerado"));
}

const categoryRouteUrls = new Set(categoryRoutes.map((route) => route.publicUrl));
const articleRouteUrls = new Set(articleRoutes.map((route) => route.publicUrl));
const otherRoutes = routeData.filter((route) => (
  !articleRouteUrls.has(route.publicUrl) && !categoryRouteUrls.has(route.publicUrl)
));

for (const route of otherRoutes) {
  const publicUrl = route.publicUrl ?? "/404";
  const outputPath = path.join(root, "_site", route.outputFile);
  const legacyPath = path.join(root, route.outputFile);
  let generated;
  let legacy;
  try {
    [generated, legacy] = await Promise.all([readFile(outputPath, "utf8"), readFile(legacyPath, "utf8")]);
  } catch (error) {
    pageError(publicUrl, `arquivo gerado ou baseline ausente (${error.message})`);
    continue;
  }

  const expectedCanonical = route.publicUrl ? `${siteUrl}${route.publicUrl}` : null;
  const generatedCanonical = canonical(generated);
  const h1Count = (generated.match(/<h1\b/gi) ?? []).length;
  if (generatedCanonical !== expectedCanonical) pageError(publicUrl, `canonical incorreto (${generatedCanonical})`);
  if (generatedCanonical?.includes(".html")) pageError(publicUrl, "canonical contém .html");
  if (h1Count !== 1) pageError(publicUrl, `quantidade de H1 inválida (${h1Count})`);
  if (!title(generated)) pageError(publicUrl, "title ausente");
  if (!meta(generated, "name", "description")) pageError(publicUrl, "description ausente");

  const expectedRobots = route.indexable ? null : "noindex,follow";
  if (meta(generated, "name", "robots") !== expectedRobots) {
    pageError(publicUrl, `robots divergente do contrato (${meta(generated, "name", "robots")})`);
  }

  for (const tag of generated.match(/<a\b[^>]*>/gi) ?? []) {
    const href = attribute(tag, "href");
    if (!href || /^(?:mailto:|tel:|javascript:)/i.test(href)) continue;
    const resolved = new URL(href, `${siteUrl}${publicUrl}`);
    if (resolved.origin !== siteUrl) continue;
    if (resolved.pathname.endsWith(".html")) pageError(publicUrl, `link interno público contém .html (${href})`);
    if (href.startsWith("#")) continue;
    const pathname = resolved.pathname.replace(/\/index(?:\.html)?$/, "/").replace(/\.html$/, "");
    if (!knownRoutes.has(pathname)) pageError(publicUrl, `link interno aponta para rota não inventariada (${href})`);
  }

  for (const tag of generated.match(/<(?:link|script|img)\b[^>]*>/gi) ?? []) {
    const reference = attribute(tag, "href") ?? attribute(tag, "src");
    if (reference?.startsWith("/assets/") || reference === "/favicon.svg") assetReferences.add(reference);
  }

  const generatedSchemas = parseJsonLd(generated, publicUrl, "gerado");
  const legacySchemas = parseJsonLd(legacy, publicUrl, "legado");
  compare(publicUrl, "URL pública/canonical", canonical(legacy), generatedCanonical);
  compare(publicUrl, "title", title(legacy), title(generated));
  compare(publicUrl, "description", meta(legacy, "name", "description"), meta(generated, "name", "description"));
  compare(publicUrl, "robots", meta(legacy, "name", "robots"), meta(generated, "name", "robots"));
  compare(publicUrl, "Open Graph/Twitter", socialMetadata(legacy), socialMetadata(generated));
  compare(publicUrl, "H1 e headings", headings(legacy), headings(generated));
  compare(publicUrl, "texto principal", mainText(legacy), mainText(generated));
  compare(publicUrl, "breadcrumb HTML", breadcrumb(legacy, publicUrl), breadcrumb(generated, publicUrl));
  compare(publicUrl, "links internos", linkDetails(legacy, publicUrl, "internal"), linkDetails(generated, publicUrl, "internal"));
  compare(publicUrl, "links externos", linkDetails(legacy, publicUrl, "external"), linkDetails(generated, publicUrl, "external"));
  compare(publicUrl, "CTAs", ctas(legacy, publicUrl), ctas(generated, publicUrl));
  compare(publicUrl, "classes/estrutura", structureSignature(legacy), structureSignature(generated));
  compare(publicUrl, "JSON-LD", legacySchemas, generatedSchemas);
  if (route.publicUrl === "/contato") compare(publicUrl, "formulário", formDetails(legacy), formDetails(generated));
}

async function listHtmlFiles(directory, prefix = "") {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) files.push(...await listHtmlFiles(path.join(directory, entry.name), relative));
    if (entry.isFile() && entry.name.endsWith(".html")) files.push(relative);
  }
  return files;
}

const generatedHtml = (await listHtmlFiles(path.join(root, "_site"))).sort();
const expectedHtml = routeData.map((route) => route.outputFile.replaceAll("\\", "/")).sort();
compare("_site", "conjunto de páginas HTML", expectedHtml, generatedHtml);

const sitemap = await readFile(path.join(root, "_site", "sitemap.xml"), "utf8");
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const expectedSitemapUrls = routeData
  .filter((route) => route.indexable && route.publicUrl)
  .map((route) => `${siteUrl}${route.publicUrl}`);
compare("/sitemap.xml", "URLs indexáveis", expectedSitemapUrls, sitemapUrls);
if (sitemapUrls.some((url) => url.includes(".html"))) errors.push("/sitemap.xml: contém URL com .html");
if (sitemapUrls.some((url) => /pages\.dev/i.test(url))) errors.push("/sitemap.xml: contém URL de preview");

const robots = (await readFile(path.join(root, "_site", "robots.txt"), "utf8")).trim();
const expectedRobots = `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml`;
if (robots.replaceAll("\r\n", "\n") !== expectedRobots) errors.push("/robots.txt: regras divergentes do baseline");

for (const reference of assetReferences) {
  try {
    const fileStat = await stat(path.join(root, "_site", reference.slice(1)));
    if (!fileStat.isFile() || fileStat.size === 0) errors.push(`Asset vazio (${reference})`);
  } catch {
    errors.push(`Asset não copiado (${reference})`);
  }
}

if (errors.length) {
  console.error(`Validação da saída falhou com ${errors.length} erro(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

for (const route of articleRoutes) console.log(`Equivalente: ${route.publicUrl}`);
for (const route of categoryRoutes) console.log(`Equivalente: ${route.publicUrl}`);
for (const route of otherRoutes) console.log(`Equivalente: ${route.publicUrl ?? "/404"}`);
console.log(`Saída válida: ${routeData.length} páginas, ${expectedSitemapUrls.length} URLs indexáveis, ${routeData.filter((route) => !route.indexable).length} páginas noindex, ${assetReferences.size} assets referenciados e zero regressões.`);

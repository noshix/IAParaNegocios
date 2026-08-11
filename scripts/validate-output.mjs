import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const siteUrl = "https://iaparanegocios.shop";
const publicUrl = "/artigos/automatizar-atendimento-whatsapp-ia";
const outputPath = path.join(root, "_site", "artigos", "automatizar-atendimento-whatsapp-ia.html");
const legacyPath = path.join(root, "artigos", "automatizar-atendimento-whatsapp-ia.html");
const errors = [];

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

function jsonLd(html) {
  return [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match, index) => {
      try {
        return JSON.parse(match[1]);
      } catch (error) {
        errors.push(`JSON-LD ${index + 1} inválido: ${error.message}`);
        return null;
      }
    })
    .filter(Boolean);
}

function normalizeInternalHref(href) {
  if (!href || /^(?:mailto:|tel:|javascript:)/i.test(href)) return null;
  const resolved = new URL(href, `${siteUrl}${publicUrl}`);
  if (resolved.origin !== siteUrl) return null;
  const pathname = resolved.pathname.replace(/\/index(?:\.html)?$/, "/").replace(/\.html$/, "");
  return `${pathname}${resolved.hash}`;
}

function internalLinks(html) {
  return (html.match(/<a\b[^>]*>/gi) ?? [])
    .map((tag) => normalizeInternalHref(attribute(tag, "href")))
    .filter(Boolean)
    .sort();
}

function breadcrumb(html) {
  const nav = html.match(/<nav\b[^>]*aria-label=["']Breadcrumb["'][^>]*>([\s\S]*?)<\/nav>/i)?.[1] ?? "";
  return [...nav.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((match) => {
    const linkTag = match[1].match(/<a\b[^>]*>/i)?.[0];
    return {
      label: plainText(match[1]),
      url: linkTag ? normalizeInternalHref(attribute(linkTag, "href")) : null
    };
  });
}

function essentialSchema(html) {
  const schemas = jsonLd(html);
  const article = schemas.find((schema) => schema["@type"] === "Article");
  const breadcrumbList = schemas.find((schema) => schema["@type"] === "BreadcrumbList");
  if (!article) errors.push("Article schema ausente");
  if (!breadcrumbList) errors.push("BreadcrumbList schema ausente");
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

function compare(label, legacyValue, generatedValue) {
  if (JSON.stringify(legacyValue) !== JSON.stringify(generatedValue)) {
    errors.push(`${label} diverge do legado`);
  }
}

const [generated, legacy] = await Promise.all([
  readFile(outputPath, "utf8"),
  readFile(legacyPath, "utf8")
]);

const expectedCanonical = `${siteUrl}${publicUrl}`;
const generatedCanonical = canonical(generated);
const h1Count = (generated.match(/<h1\b/gi) ?? []).length;

if (generatedCanonical !== expectedCanonical) errors.push(`Canonical incorreto (${generatedCanonical})`);
if (generatedCanonical?.includes(".html")) errors.push("Canonical contém .html");
if (h1Count !== 1) errors.push(`Quantidade de H1 inválida (${h1Count})`);

for (const tag of generated.match(/<a\b[^>]*>/gi) ?? []) {
  const href = attribute(tag, "href");
  if (href && !/^https?:\/\//i.test(href) && href.split(/[?#]/)[0].endsWith(".html")) {
    errors.push(`Link público contém .html (${href})`);
  }
}

const outputSchemas = jsonLd(generated);
const articleSchema = outputSchemas.find((schema) => schema["@type"] === "Article");
if (articleSchema?.datePublished || articleSchema?.dateModified) {
  errors.push("Article schema legacy-undated não pode conter datas");
}

const routeData = JSON.parse(await readFile(path.join(root, "src", "_data", "routes.json"), "utf8"));
const duplicateRoutes = routeData.map((route) => route.publicUrl).filter(Boolean)
  .filter((route, index, all) => all.indexOf(route) !== index);
if (duplicateRoutes.length) errors.push(`Rota duplicada (${[...new Set(duplicateRoutes)].join(", ")})`);

const knownRoutes = new Set(routeData.map((route) => route.publicUrl).filter(Boolean));
for (const tag of generated.match(/<a\b[^>]*>/gi) ?? []) {
  const href = attribute(tag, "href");
  if (!href || /^(?:mailto:|tel:|javascript:)/i.test(href)) continue;
  const resolved = new URL(href, `${siteUrl}${publicUrl}`);
  if (resolved.origin !== siteUrl) continue;
  const pathname = resolved.pathname.replace(/\/index(?:\.html)?$/, "/").replace(/\.html$/, "");
  if (!knownRoutes.has(pathname)) errors.push(`Link interno aponta para rota não inventariada (${href})`);
  if (resolved.hash && pathname === publicUrl) {
    const id = decodeURIComponent(resolved.hash.slice(1)).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!new RegExp(`\\bid=["']${id}["']`, "i").test(generated)) {
      errors.push(`Âncora interna inexistente (${href})`);
    }
  }
}

for (const asset of ["_site/assets/css/styles.css", "_site/assets/js/main.js", "_site/favicon.svg"]) {
  try {
    const fileStat = await stat(path.join(root, asset));
    if (!fileStat.isFile() || fileStat.size === 0) errors.push(`Asset vazio (${asset})`);
  } catch {
    errors.push(`Asset não copiado (${asset})`);
  }
}

compare("URL pública/canonical", canonical(legacy), generatedCanonical);
compare("title", title(legacy), title(generated));
compare("description", meta(legacy, "name", "description"), meta(generated, "name", "description"));
compare("H1 e headings", headings(legacy), headings(generated));
compare("texto principal", articleText(legacy), articleText(generated));
compare("links internos", internalLinks(legacy), internalLinks(generated));
compare("robots", meta(legacy, "name", "robots"), meta(generated, "name", "robots"));
compare("breadcrumb HTML", breadcrumb(legacy), breadcrumb(generated));
compare("JSON-LD essencial", essentialSchema(legacy), essentialSchema(generated));

if (errors.length) {
  console.error(`Validação da saída falhou com ${errors.length} erro(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log("Saída válida: canonical, H1, links, assets, JSON-LD e rota física aprovados.");
console.log("Baseline aprovado: title, description, headings, texto, links, robots, breadcrumb e schemas essenciais equivalentes.");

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

function mainText(html) {
  return plainText(html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "");
}

function articleText(html) {
  return plainText(html.match(/<article\b[^>]*class=["'][^"']*\bprose\b[^"']*["'][^>]*>([\s\S]*?)<\/article>/i)?.[1] ?? "");
}

function contentFingerprint(value) {
  return value
    .normalize("NFC")
    .toLocaleLowerCase("pt-BR")
    .match(/[\p{L}\p{N}]+/gu)
    ?.sort((left, right) => left.localeCompare(right, "pt-BR"))
    .join("|") ?? "";
}

function parseJsonLd(html, publicUrl) {
  return [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match, index) => {
      try {
        return JSON.parse(match[1]);
      } catch (error) {
        pageError(publicUrl, `JSON-LD ${index + 1} inválido: ${error.message}`);
        return null;
      }
    })
    .filter(Boolean);
}

function normalizeInternalUrl(href, publicUrl) {
  if (!href || /^(?:mailto:|tel:|javascript:)/i.test(href)) return null;
  const resolved = new URL(href, `${siteUrl}${publicUrl}`);
  if (resolved.origin !== siteUrl) return null;
  const pathname = resolved.pathname.replace(/\/index(?:\.html)?$/, "/").replace(/\.html$/, "");
  return `${pathname}${resolved.search}${resolved.hash}`;
}

function elementBlocks(html, tagName) {
  return [...html.matchAll(new RegExp(`<${tagName}\\b[^>]*>[\\s\\S]*?<\\/${tagName}>`, "gi"))]
    .map((match) => match[0]);
}

function navByLabel(html, label) {
  return elementBlocks(html, "nav").find((block) => {
    const openingTag = block.match(/<nav\b[^>]*>/i)?.[0] ?? "";
    return attribute(openingTag, "aria-label") === label;
  }) ?? "";
}

function orderedInternalPaths(html, publicUrl) {
  return (html.match(/<a\b[^>]*>/gi) ?? [])
    .map((tag) => normalizeInternalUrl(attribute(tag, "href"), publicUrl))
    .filter(Boolean)
    .map((url) => url.split(/[?#]/)[0]);
}

function currentInternalPaths(html, publicUrl) {
  return [...new Set((html.match(/<a\b[^>]*>/gi) ?? [])
    .filter((tag) => attribute(tag, "aria-current") === "page")
    .map((tag) => normalizeInternalUrl(attribute(tag, "href"), publicUrl))
    .filter(Boolean)
    .map((url) => url.split(/[?#]/)[0]))];
}

function navigationItemUrl(item, categories) {
  return item.url ?? categories[item.categoryId]?.publicUrl ?? null;
}

function groupPaths(groups, navigation, categories) {
  const paths = [];
  for (const group of groups) {
    if (group.useTopics) {
      for (const topicId of navigation.topics) paths.push(categories[topicId]?.publicUrl);
    }
    for (const itemId of group.primaryIds ?? []) {
      const item = navigation.primary.find((candidate) => candidate.id === itemId);
      paths.push(navigationItemUrl(item ?? {}, categories));
    }
    if (group.includeCta) paths.push(navigation.cta.url);
    for (const itemId of group.utilityIds ?? []) {
      paths.push(navigation.utility.find((candidate) => candidate.id === itemId)?.url);
    }
  }
  return paths.filter(Boolean);
}

function expectedActivePath(route, categories, navigation, articleCategories) {
  if (route.publicUrl === "/") return "/";
  if (route.type === "article") return categories[articleCategories.get(route.publicUrl)]?.publicUrl ?? null;
  const category = Object.values(categories).find((item) => item.publicUrl === route.publicUrl);
  if (category) return category.publicUrl;
  if (route.type === "segment") return "/ia-para-negocios";

  const shellPaths = [
    ...navigation.primary.map((item) => navigationItemUrl(item, categories)),
    navigation.cta.url,
    ...navigation.utility.map((item) => item.url)
  ];
  return shellPaths.includes(route.publicUrl) ? route.publicUrl : null;
}

function validateShell(html, route, publicUrl, categories, navigation, articleCategories) {
  const headers = elementBlocks(html, "header");
  const footers = elementBlocks(html, "footer");
  if (headers.length !== 1) pageError(publicUrl, `quantidade de headers inválida (${headers.length})`);
  if (footers.length !== 1) pageError(publicUrl, `quantidade de footers inválida (${footers.length})`);
  const header = headers[0] ?? "";
  const footer = footers[0] ?? "";
  const primaryNav = navByLabel(header, "Navegação principal");
  const topicNav = navByLabel(header, "Assuntos");
  const mobileNav = navByLabel(header, "Menu móvel");

  if (!primaryNav) pageError(publicUrl, "navegação principal ausente");
  if (!topicNav) pageError(publicUrl, "navegação temática ausente");
  if (!mobileNav) pageError(publicUrl, "menu móvel ausente");

  const expectedPrimary = navigation.primary.map((item) => navigationItemUrl(item, categories));
  const expectedTopics = navigation.topics.map((topicId) => categories[topicId]?.publicUrl);
  const expectedMobile = groupPaths(navigation.mobileGroups, navigation, categories);
  const expectedFooter = ["/", ...groupPaths(navigation.footerGroups, navigation, categories)];
  const contracts = [
    ["links da navegação principal", expectedPrimary, orderedInternalPaths(primaryNav, publicUrl)],
    ["links da navegação temática", expectedTopics, orderedInternalPaths(topicNav, publicUrl)],
    ["links do menu móvel", expectedMobile, orderedInternalPaths(mobileNav, publicUrl)],
    ["links internos do footer", expectedFooter, orderedInternalPaths(footer, publicUrl)]
  ];
  for (const [label, expected, actual] of contracts) {
    if (JSON.stringify(expected) !== JSON.stringify(actual)) pageError(publicUrl, `${label} divergem dos dados centrais`);
  }

  const mobileOpeningTag = mobileNav.match(/<nav\b[^>]*>/i)?.[0] ?? "";
  if (!/\shidden(?:\s|=|>)/i.test(`${mobileOpeningTag} `)) pageError(publicUrl, "menu móvel não inicia oculto");

  const ids = (html.match(/<[a-z][^>]*\sid=["'][^"']+["'][^>]*>/gi) ?? [])
    .map((tag) => attribute(tag, "id"));
  const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  if (duplicateIds.length) pageError(publicUrl, `IDs duplicados (${duplicateIds.join(", ")})`);

  const interactiveTags = html.match(/<(?:form|input|button)\b[^>]*>/gi) ?? [];
  if (interactiveTags.some((tag) => attribute(tag, "type") === "search" || /(?:data-search|newsletter|boletim)/i.test(tag))) {
    pageError(publicUrl, "controle inoperante de busca ou newsletter presente");
  }

  const activePath = expectedActivePath(route, categories, navigation, articleCategories);
  const headerSupportsActivePath = activePath && (
    activePath === "/"
    || expectedPrimary.includes(activePath)
    || expectedTopics.includes(activePath)
    || navigation.cta.url === activePath
  );
  const expectedHeaderCurrent = headerSupportsActivePath ? [activePath] : [];
  const expectedFooterCurrent = activePath ? [activePath] : [];
  if (JSON.stringify(currentInternalPaths(header, publicUrl)) !== JSON.stringify(expectedHeaderCurrent)) {
    pageError(publicUrl, "aria-current do header incorreto");
  }
  if (JSON.stringify(currentInternalPaths(footer, publicUrl)) !== JSON.stringify(expectedFooterCurrent)) {
    pageError(publicUrl, "aria-current do footer incorreto");
  }
}

function formDetails(html) {
  const form = html.match(/<form\b[^>]*id=["']contactForm["'][^>]*>([\s\S]*?)<\/form>/i);
  if (!form) return null;
  const tags = form[1].match(/<[a-z][^>]*>/gi) ?? [];
  const noticeTag = tags.find((tag) => attribute(tag, "id") === "formNotice") ?? "";
  const fallbackTag = tags.find((tag) => attribute(tag, "id") === "formFallback") ?? "";
  return {
    controls: [...form[1].matchAll(/<(input|select|textarea)\b[^>]*>/gi)].map((match) => ({
      tag: match[1].toLowerCase(),
      id: attribute(match[0], "id"),
      name: attribute(match[0], "name"),
      type: attribute(match[0], "type"),
      required: /\srequired(?:\s|>|=)/i.test(`${match[0]} `),
      autocomplete: attribute(match[0], "autocomplete"),
      inputmode: attribute(match[0], "inputmode"),
      describedBy: attribute(match[0], "aria-describedby")
    })),
    labels: [...form[1].matchAll(/<label\b[^>]*for=["']([^"']+)["'][^>]*>/gi)].map((match) => match[1]),
    errors: tags
      .filter((tag) => (attribute(tag, "class") ?? "").split(/\s+/).includes("field-error"))
      .map((tag) => attribute(tag, "id"))
      .filter(Boolean),
    liveNotice: attribute(noticeTag, "role") === "status" && attribute(noticeTag, "aria-live") === "polite",
    fallback: /\shidden(?:\s|=|>)/i.test(`${fallbackTag} `)
  };
}

function validateGlobalAccessibility(html, publicUrl) {
  const tags = html.match(/<[a-z][^>]*>/gi) ?? [];
  const skipLink = tags.find((tag) => (
    /^<a\b/i.test(tag)
    && (attribute(tag, "class") ?? "").split(/\s+/).includes("skip-link")
  ));
  const mainTag = tags.find((tag) => /^<main\b/i.test(tag)) ?? "";
  const menuButton = tags.find((tag) => (
    /^<button\b/i.test(tag)
    && (attribute(tag, "class") ?? "").split(/\s+/).includes("menu-btn")
  )) ?? "";
  const mobileNav = tags.find((tag) => /^<nav\b/i.test(tag) && attribute(tag, "id") === "menu-movel") ?? "";

  if (attribute(skipLink ?? "", "href") !== "#conteudo-principal") {
    pageError(publicUrl, "skip link ausente ou inválido");
  }
  if (attribute(mainTag, "id") !== "conteudo-principal" || attribute(mainTag, "tabindex") !== "-1") {
    pageError(publicUrl, "main não está preparado para o skip link");
  }
  if (attribute(menuButton, "aria-expanded") !== "false" || attribute(menuButton, "aria-controls") !== "menu-movel") {
    pageError(publicUrl, "controle acessível do menu móvel ausente");
  }
  if (!attribute(mobileNav, "aria-label")) {
    pageError(publicUrl, "navegação móvel acessível ausente");
  }
  if (!/\shidden(?:\s|=|>)/i.test(`${mobileNav} `)) {
    pageError(publicUrl, "navegação móvel deve iniciar oculta");
  }
}

function validateSocialMetadata(html, route, publicUrl, articleMedia) {
  const expectedCanonical = route.publicUrl ? `${siteUrl}${route.publicUrl}` : null;
  const media = articleMedia.get(route.publicUrl);
  const expectedImage = media?.ogImage ? `${siteUrl}${media.ogImage}` : null;
  const values = {
    ogType: meta(html, "property", "og:type"),
    ogTitle: meta(html, "property", "og:title"),
    ogDescription: meta(html, "property", "og:description"),
    ogUrl: meta(html, "property", "og:url"),
    twitterCard: meta(html, "name", "twitter:card"),
    twitterTitle: meta(html, "name", "twitter:title"),
    twitterDescription: meta(html, "name", "twitter:description"),
    ogImage: meta(html, "property", "og:image"),
    ogImageAlt: meta(html, "property", "og:image:alt"),
    twitterImage: meta(html, "name", "twitter:image"),
    twitterImageAlt: meta(html, "name", "twitter:image:alt")
  };
  for (const key of ["ogType", "ogTitle", "ogDescription", "twitterCard", "twitterTitle", "twitterDescription"]) {
    if (!values[key]) pageError(publicUrl, `${key} ausente`);
  }
  if (values.ogUrl !== expectedCanonical) pageError(publicUrl, `og:url incorreto (${values.ogUrl})`);
  if (values.ogImage !== expectedImage || values.twitterImage !== expectedImage) {
    pageError(publicUrl, "imagem social diverge do contrato editorial");
  }
  if (expectedImage) {
    if (values.twitterCard !== "summary_large_image") pageError(publicUrl, "Twitter Card com imagem deve usar summary_large_image");
    if (values.ogImageAlt !== media.imageAlt || values.twitterImageAlt !== media.imageAlt) {
      pageError(publicUrl, "alt da imagem social diverge do imageAlt editorial");
    }
  } else if (values.twitterCard !== "summary") {
    pageError(publicUrl, "Twitter Card sem imagem deve usar summary");
  }
}

function validateSchemas(schemas, route, publicUrl, html, articleMedia) {
  const article = schemas.find((schema) => schema["@type"] === "Article");
  const breadcrumbList = schemas.find((schema) => schema["@type"] === "BreadcrumbList");
  const organization = schemas.find((schema) => schema["@type"] === "Organization");
  const hasBreadcrumb = /<nav\b[^>]*aria-label=["']Breadcrumb["']/i.test(html);

  if (route.type === "article") {
    if (!article) {
      pageError(publicUrl, "Article schema ausente");
    } else {
      const expectedCanonical = `${siteUrl}${route.publicUrl}`;
      if (!article.headline || !article.description) pageError(publicUrl, "Article schema sem headline ou description");
      if (article.mainEntityOfPage?.["@id"] !== expectedCanonical) pageError(publicUrl, "mainEntityOfPage incorreto");
      if (!article.author?.name || !article.publisher?.name) pageError(publicUrl, "Article schema sem author ou publisher");
      if (article.datePublished || article.dateModified) pageError(publicUrl, "Article schema contém data editorial não documentada");
      const expectedImage = articleMedia.get(route.publicUrl)?.ogImage;
      if (article.image !== (expectedImage ? `${siteUrl}${expectedImage}` : undefined)) {
        pageError(publicUrl, "imagem do Article schema diverge do contrato editorial");
      }
    }
  } else if (article) {
    pageError(publicUrl, "Article schema presente fora de artigo");
  }

  if (hasBreadcrumb && !breadcrumbList) pageError(publicUrl, "BreadcrumbList ausente");
  if (!hasBreadcrumb && breadcrumbList) pageError(publicUrl, "BreadcrumbList sem breadcrumb visível");
  if (breadcrumbList) {
    const items = breadcrumbList.itemListElement;
    if (!Array.isArray(items) || !items.length) pageError(publicUrl, "BreadcrumbList vazio");
    items?.forEach((item, index) => {
      if (item.position !== index + 1 || !item.name || !item.item?.startsWith(siteUrl)) {
        pageError(publicUrl, `item ${index + 1} do BreadcrumbList inválido`);
      }
    });
  }

  if (route.type === "home") {
    if (!organization?.name || organization.url !== `${siteUrl}/`) pageError(publicUrl, "Organization schema ausente ou inválido");
  } else if (organization) {
    pageError(publicUrl, "Organization schema de página presente fora da home");
  }
}

function validateResponsiveImages(html, publicUrl, imageConfig) {
  const pictureBlocks = elementBlocks(html, "picture");
  const editorialImages = (html.match(/<img\b[^>]*data-image-preset=["'][^"']+["'][^>]*>/gi) ?? []);
  let priorityCount = 0;

  for (const img of editorialImages) {
    const presetName = attribute(img, "data-image-preset");
    const preset = imageConfig.presets?.[presetName];
    if (!preset) {
      pageError(publicUrl, `preset de imagem desconhecido (${presetName})`);
      continue;
    }

    const alt = attribute(img, "alt");
    const decorative = attribute(img, "data-image-decorative") === "true";
    if (alt === null) pageError(publicUrl, "imagem editorial sem alt");
    if (alt === "" && !decorative) pageError(publicUrl, "alt vazio sem intenção decorativa explícita");
    if (alt && decorative) pageError(publicUrl, "imagem decorativa possui alt informativo");
    if (!/^\d+$/.test(attribute(img, "width") ?? "") || !/^\d+$/.test(attribute(img, "height") ?? "")) {
      pageError(publicUrl, "imagem editorial sem width/height intrínsecos");
    }
    if (attribute(img, "sizes") !== preset.sizes) pageError(publicUrl, `sizes incorreto no preset ${presetName}`);
    if (attribute(img, "decoding") !== "async") pageError(publicUrl, "imagem editorial sem decoding=async");

    const loading = attribute(img, "loading");
    const priority = attribute(img, "fetchpriority") === "high";
    if (priority) {
      priorityCount += 1;
      if (loading === "lazy") pageError(publicUrl, "imagem prioritária não pode usar lazy loading");
    } else if (loading !== "lazy") {
      pageError(publicUrl, "imagem não prioritária deve usar lazy loading");
    }

    const picture = pictureBlocks.find((block) => block.includes(img));
    if (imageConfig.formats.length > 1 && !picture) pageError(publicUrl, "imagem multiformato sem elemento picture");
    const responsiveTags = picture?.match(/<(?:source|img)\b[^>]*>/gi) ?? [img];
    const srcsets = responsiveTags.map((tag) => attribute(tag, "srcset")).filter(Boolean);
    if (!srcsets.length) pageError(publicUrl, "imagem responsiva sem srcset");
    for (const srcset of srcsets) {
      const entries = srcset.split(",").map((entry) => entry.trim()).filter(Boolean);
      if (!entries.length || entries.some((entry) => !/^\S+\s+\d+w$/.test(entry))) {
        pageError(publicUrl, `srcset malformado (${srcset})`);
      }
      if (entries.length > 1 && !attribute(img, "sizes")) pageError(publicUrl, "srcset com múltiplas larguras sem sizes");
    }
  }

  if (priorityCount > 1) pageError(publicUrl, "mais de uma imagem com fetchpriority=high");
}

function validateEditorialHome(html, publicUrl, home) {
  const expectedArticleIds = [
    home.featuredArticleId,
    ...home.secondaryArticleIds,
    ...home.practicalArticleIds,
    ...home.starterArticleIds
  ];
  const articleBlocks = elementBlocks(html, "article")
    .filter((block) => /\bdata-article-id=/i.test(block));
  const renderedArticleIds = articleBlocks.map((block) => (
    attribute(block.match(/<article\b[^>]*>/i)?.[0] ?? "", "data-article-id")
  ));
  if (JSON.stringify(renderedArticleIds) !== JSON.stringify(expectedArticleIds)) {
    pageError(publicUrl, "ordem editorial dos artigos diverge de home.json");
  }
  if (new Set(renderedArticleIds).size !== renderedArticleIds.length) {
    pageError(publicUrl, "artigo repetido na composição editorial");
  }

  const priorityImages = html.match(/<img\b[^>]*fetchpriority=["']high["'][^>]*>/gi) ?? [];
  if (priorityImages.length !== 1) {
    pageError(publicUrl, `home deve possuir exatamente uma imagem prioritária (${priorityImages.length})`);
  }
  const featuredBlock = articleBlocks.find((block) => (
    attribute(block.match(/<article\b[^>]*>/i)?.[0] ?? "", "data-article-id") === home.featuredArticleId
  ));
  if (!featuredBlock || !/fetchpriority=["']high["']/i.test(featuredBlock)) {
    pageError(publicUrl, "imagem prioritária não pertence ao destaque principal");
  }
  if (!/\bdata-article-variant=["']feature["']/i.test(featuredBlock ?? "")) {
    pageError(publicUrl, "destaque principal não usa a variante feature");
  }

  const segmentLinks = (html.match(/<a\b[^>]*>/gi) ?? [])
    .map((tag) => attribute(tag, "href"))
    .filter((href) => href?.startsWith("/ia-para/"));
  if (segmentLinks.length !== 6 || new Set(segmentLinks).size !== 6) {
    pageError(publicUrl, "home deve listar exatamente os seis segmentos reais");
  }
}

function validateContactForm(html, publicUrl) {
  const form = formDetails(html);
  if (!form) {
    pageError(publicUrl, "formulário de contato ausente");
    return;
  }
  const expected = [
    { id: "nome", name: "nome", required: true, autocomplete: "name" },
    { id: "empresa", name: "empresa", required: false, autocomplete: "organization" },
    { id: "whatsapp", name: "whatsapp", type: "tel", required: true, autocomplete: "tel", inputmode: "tel" },
    { id: "email", name: "email", type: "email", required: true, autocomplete: "email" },
    { id: "tipo", name: "tipo", required: true },
    { id: "mensagem", name: "mensagem", required: true }
  ];
  for (const contract of expected) {
    const control = form.controls.find((item) => item.id === contract.id);
    if (!control) {
      pageError(publicUrl, `campo ${contract.id} ausente`);
      continue;
    }
    for (const [key, value] of Object.entries(contract)) {
      if (control[key] !== value) pageError(publicUrl, `campo ${contract.id} com ${key} incorreto`);
    }
    if (!form.labels.includes(contract.id)) pageError(publicUrl, `label ausente para ${contract.id}`);
    if (contract.required) {
      const errorId = `${contract.id}-error`;
      if (control.describedBy !== errorId || !form.errors.includes(errorId)) {
        pageError(publicUrl, `mensagem de erro não associada a ${contract.id}`);
      }
    }
  }
  if (!form.liveNotice) pageError(publicUrl, "feedback aria-live do formulário ausente");
  if (!form.fallback) pageError(publicUrl, "fallback do formulário ausente");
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

const [routeData, categories, navigation, imageConfig, home] = await Promise.all([
  readFile(path.join(root, "src", "_data", "routes.json"), "utf8").then(JSON.parse),
  readFile(path.join(root, "src", "_data", "categories.json"), "utf8").then(JSON.parse),
  readFile(path.join(root, "src", "_data", "navigation.json"), "utf8").then(JSON.parse),
  readFile(path.join(root, "src", "_data", "images.json"), "utf8").then(JSON.parse),
  readFile(path.join(root, "src", "_data", "home.json"), "utf8").then(JSON.parse)
]);
const articleCategories = new Map();
const articleMedia = new Map();
for (const file of await readdir(path.join(root, "src", "content", "articles"))) {
  if (!file.endsWith(".md")) continue;
  const source = await readFile(path.join(root, "src", "content", "articles", file), "utf8");
  const slug = source.match(/^slug:\s*["']?([^"'\r\n]+)["']?\s*$/m)?.[1]?.trim();
  const category = source.match(/^category:\s*["']?([^"'\r\n]+)["']?\s*$/m)?.[1]?.trim();
  const image = source.match(/^image:\s*["']?([^"'\r\n]+)["']?\s*$/m)?.[1]?.trim();
  const imageAlt = source.match(/^imageAlt:\s*["']?([^"'\r\n]*)["']?\s*$/m)?.[1]?.trim();
  const ogImage = source.match(/^ogImage:\s*["']?([^"'\r\n]+)["']?\s*$/m)?.[1]?.trim();
  if (slug && category) articleCategories.set(`/artigos/${slug}`, category);
  if (slug) articleMedia.set(`/artigos/${slug}`, { image, imageAlt, ogImage });
}
const duplicateRoutes = routeData.map((route) => route.publicUrl).filter(Boolean)
  .filter((route, index, all) => all.indexOf(route) !== index);
if (duplicateRoutes.length) errors.push(`Rota duplicada (${[...new Set(duplicateRoutes)].join(", ")})`);

const knownRoutes = new Set(routeData.map((route) => route.publicUrl).filter(Boolean));
const assetReferences = new Set();

for (const route of routeData) {
  const publicUrl = route.publicUrl ?? "/404";
  const outputPath = path.join(root, "_site", route.outputFile);
  const legacyPath = path.join(root, route.outputFile);
  let html;
  let legacy;
  try {
    [html, legacy] = await Promise.all([readFile(outputPath, "utf8"), readFile(legacyPath, "utf8")]);
  } catch (error) {
    pageError(publicUrl, `arquivo gerado ou referência editorial ausente (${error.message})`);
    continue;
  }

  const expectedCanonical = route.publicUrl ? `${siteUrl}${route.publicUrl}` : null;
  const generatedCanonical = canonical(html);
  const h1Count = (html.match(/<h1\b/gi) ?? []).length;
  const expectedRobots = route.indexable ? null : "noindex,follow";
  const editorialText = mainText(html);

  if (generatedCanonical !== expectedCanonical) pageError(publicUrl, `canonical incorreto (${generatedCanonical})`);
  if (generatedCanonical?.includes(".html")) pageError(publicUrl, "canonical contém .html");
  if (h1Count !== 1) pageError(publicUrl, `quantidade de H1 inválida (${h1Count})`);
  if (!title(html)) pageError(publicUrl, "title ausente");
  if (!meta(html, "name", "description")) pageError(publicUrl, "description ausente");
  if (meta(html, "name", "robots") !== expectedRobots) pageError(publicUrl, "robots divergente do contrato");
  if (!editorialText) pageError(publicUrl, "conteúdo principal vazio");
  if (route.type !== "home" && contentFingerprint(mainText(legacy)) !== contentFingerprint(editorialText)) {
    pageError(publicUrl, "conteúdo editorial diverge da referência legada");
  }
  if (route.type === "article" && articleText(html).length < 80) pageError(publicUrl, "corpo editorial do artigo ausente ou muito curto");

  if (articleMedia.get(route.publicUrl)?.image && !/<img\b[^>]*data-image-preset=["']hero["']/i.test(html)) {
    pageError(publicUrl, "imagem editorial declarada não foi gerada no artigo");
  }

  validateGlobalAccessibility(html, publicUrl);
  validateShell(html, route, publicUrl, categories, navigation, articleCategories);
  validateSocialMetadata(html, route, publicUrl, articleMedia);
  validateSchemas(parseJsonLd(html, publicUrl), route, publicUrl, html, articleMedia);
  validateResponsiveImages(html, publicUrl, imageConfig);
  if (route.type === "home") validateEditorialHome(html, publicUrl, home);
  if (route.publicUrl === "/contato") validateContactForm(html, publicUrl);

  const listedArticleUrls = [];
  for (const tag of html.match(/<a\b[^>]*>/gi) ?? []) {
    const href = attribute(tag, "href");
    if (!href) continue;
    if (attribute(tag, "target") === "_blank" && !/\bnoopener\b/i.test(attribute(tag, "rel") ?? "")) {
      pageError(publicUrl, `link target=_blank sem noopener (${href})`);
    }
    const internal = normalizeInternalUrl(href, publicUrl);
    if (!internal) continue;
    const pathname = internal.split(/[?#]/)[0];
    if (new URL(href, `${siteUrl}${publicUrl}`).pathname.endsWith(".html")) {
      pageError(publicUrl, `link interno público contém .html (${href})`);
    }
    if (!href.startsWith("#") && !knownRoutes.has(pathname)) {
      pageError(publicUrl, `link interno aponta para rota não inventariada (${href})`);
    }
    if (internal.includes("#") && pathname === (route.publicUrl ?? "/404")) {
      const id = decodeURIComponent(internal.split("#")[1]).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (!new RegExp(`\\bid=["']${id}["']`, "i").test(html)) pageError(publicUrl, `âncora interna inexistente (${href})`);
    }
    if (/\bcard-link\b/i.test(attribute(tag, "class") ?? "") && pathname.startsWith("/artigos/")) {
      listedArticleUrls.push(pathname);
    }
  }
  for (const duplicate of listedArticleUrls.filter((url, index, all) => all.indexOf(url) !== index)) {
    pageError(publicUrl, `artigo duplicado na listagem (${duplicate})`);
  }

  for (const tag of html.match(/<(?:link|script|img|source)\b[^>]*>/gi) ?? []) {
    const reference = attribute(tag, "href") ?? attribute(tag, "src");
    if (reference?.startsWith("/assets/") || reference?.startsWith("/img/") || reference === "/favicon.svg") assetReferences.add(reference);
    for (const entry of (attribute(tag, "srcset") ?? "").split(",")) {
      const srcsetReference = entry.trim().split(/\s+/)[0];
      if (srcsetReference?.startsWith("/img/")) assetReferences.add(srcsetReference);
    }
  }
  const socialImage = meta(html, "property", "og:image");
  if (socialImage?.startsWith(`${siteUrl}/assets/`)) assetReferences.add(socialImage.slice(siteUrl.length));
}

const generatedHtml = (await listHtmlFiles(path.join(root, "_site"))).sort();
const expectedHtml = routeData.map((route) => route.outputFile.replaceAll("\\", "/")).sort();
if (JSON.stringify(generatedHtml) !== JSON.stringify(expectedHtml)) {
  errors.push("_site: conjunto de páginas HTML diverge do inventário de rotas");
}

const sitemap = await readFile(path.join(root, "_site", "sitemap.xml"), "utf8");
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const expectedSitemapUrls = routeData
  .filter((route) => route.indexable && route.publicUrl)
  .map((route) => `${siteUrl}${route.publicUrl}`);
if (JSON.stringify(sitemapUrls) !== JSON.stringify(expectedSitemapUrls)) errors.push("/sitemap.xml: URLs indexáveis divergentes");
if (sitemapUrls.some((url) => url.includes(".html"))) errors.push("/sitemap.xml: contém URL com .html");
if (sitemapUrls.some((url) => /pages\.dev/i.test(url))) errors.push("/sitemap.xml: contém URL de preview");
if (/<lastmod>/i.test(sitemap)) errors.push("/sitemap.xml: contém lastmod não documentado");

const robots = (await readFile(path.join(root, "_site", "robots.txt"), "utf8")).trim();
const expectedRobotsFile = `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml`;
if (robots.replaceAll("\r\n", "\n") !== expectedRobotsFile) errors.push("/robots.txt: regras divergentes do contrato");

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

for (const route of routeData) console.log(`Validada: ${route.publicUrl ?? "/404"}`);
console.log(`Saída válida: ${routeData.length} páginas, ${expectedSitemapUrls.length} URLs indexáveis, ${routeData.filter((route) => !route.indexable).length} páginas noindex, ${assetReferences.size} assets e referências editoriais preservadas sem equivalência estrutural.`);

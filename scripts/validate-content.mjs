import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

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
    if (key === "url" && typeof item === "string" && item.includes(".html")) {
      errors.push(`${label}.${key}: link público contém .html (${item})`);
    }
    visitUrls(item, `${label}.${key}`);
  }
}

const [site, authors, categories, navigation, routes] = await Promise.all([
  readJson("src/_data/site.json"),
  readJson("src/_data/authors.json"),
  readJson("src/_data/categories.json"),
  readJson("src/_data/navigation.json"),
  readJson("src/_data/routes.json")
]);

if (site) {
  for (const field of ["name", "url", "domain", "slogan", "email", "whatsapp"]) {
    if (!site[field]) errors.push(`site.json: campo obrigatório ausente (${field})`);
  }
  if (site.url !== "https://iaparanegocios.shop") {
    errors.push(`site.json: domínio canônico inesperado (${site.url})`);
  }
}

if (navigation) visitUrls(navigation, "navigation.json");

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

    const expectedSource = route.source === "eleventy"
      ? path.join(root, "src", "content", "articles", `${path.basename(route.outputFile, ".html")}.md`)
      : path.join(root, route.outputFile);
    try {
      await readFile(expectedSource);
    } catch {
      errors.push(`routes.json: fonte ${route.source} ausente para ${route.publicUrl ?? route.outputFile}`);
    }
  }
}

const markdownDirectory = path.join(root, "src", "content");
const markdownFiles = await findMarkdown(markdownDirectory);
const ids = [];
const slugs = [];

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

  if (id) ids.push(id);
  if (slug) slugs.push(slug);
  if (author && !authors?.[author]) errors.push(`${file}: autor inexistente (${author})`);
  if (category && !categories?.[category]) errors.push(`${file}: categoria inexistente (${category})`);
  if (fields.has("canonical")) errors.push(`${file}: canonical deve ser calculado, não declarado no Markdown`);
  if (slug.includes(".html") || slug.includes("/")) errors.push(`${file}: slug inválido (${slug})`);

  const frontMatterBlock = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  if (!/^tags:\s*\r?\n(?:\s+-\s+.+\r?\n?)+/m.test(`${frontMatterBlock}\n`)) {
    errors.push(`${file}: tags deve conter ao menos um item YAML`);
  }
  if (status === "legacy-undated" && (/^datePublished:/m.test(frontMatterBlock) || /^dateModified:/m.test(frontMatterBlock))) {
    errors.push(`${file}: legacy-undated não pode declarar datePublished/dateModified`);
  }

  const publicUrl = `/artigos/${slug}`;
  const route = routes?.find((item) => item.publicUrl === publicUrl);
  if (!route || route.source !== "eleventy") errors.push(`${file}: rota Eleventy não registrada (${publicUrl})`);
}

for (const duplicate of findDuplicates(ids)) errors.push(`Conteúdo com id duplicado (${duplicate})`);
for (const duplicate of findDuplicates(slugs)) errors.push(`Conteúdo com slug duplicado (${duplicate})`);

if (errors.length) {
  console.error(`Validação de conteúdo falhou com ${errors.length} erro(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`Conteúdo válido: ${markdownFiles.length} artigo(s), ${routes.length} registro(s) de rota e zero duplicações.`);

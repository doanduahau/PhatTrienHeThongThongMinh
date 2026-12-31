import "dotenv/config";
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { PrismaClient } from "@prisma/client";

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    apply: { type: "boolean", default: false },
    "via-api": { type: "boolean", default: false },
    storefront: { type: "string", default: "http://localhost:3000" },
  },
});

// Share one database session across the concurrent storefront checks.
const dbUrl = options["via-api"] ? null : new URL(process.env.DATABASE_URL);
dbUrl?.searchParams.set("connection_limit", "1");
const prisma = dbUrl && new PrismaClient({ datasourceUrl: dbUrl.href });
const backend = `http://localhost:${Number(process.env.PORT || 5000)}/api`;
const select = { id: true, name: true, color: true, imageUrl: true };
const colorOf = (value) => value || null;
const matches = (record, entry) => record?.name === entry.name && colorOf(record.color) === colorOf(entry.color);
const isEmpty = (value) => value === null || value === "";

async function readApi(path, options) {
  const response = await fetch(`${backend}${path}`, { ...options, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
  return (await response.json()).data;
}

async function getAdminToken() {
  const session = await readApi("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      account: process.env.SEED_ADMIN_USERNAME || "admin",
      password: process.env.SEED_ADMIN_PASSWORD || "admin123",
    }),
  });
  if (session.user?.role !== "admin" || !session.token) throw new Error("A project admin account is required.");
  return session.token;
}

const imageChecks = new Map();
async function imageLoads(imageUrl) {
  if (!imageChecks.has(imageUrl)) {
    const check = (async () => {
      const proxy = new URL("/_next/image", options.storefront);
      proxy.search = new URLSearchParams({ url: imageUrl, w: "384", q: "75" });
      const response = await fetch(proxy, { signal: AbortSignal.timeout(15000) });
      const type = response.headers.get("content-type");
      return response.ok && type?.startsWith("image/") && (await response.arrayBuffer()).byteLength > 0;
    })();
    imageChecks.set(imageUrl, check);
  }
  return imageChecks.get(imageUrl);
}

const findProduct = (id) => options["via-api"]
  ? readApi(`/products/${id}`)
  : prisma.product.findUnique({ where: { id }, select });

async function applyImage(entry, token) {
  const { id, name, color, imageUrl } = entry;
  if (options["via-api"]) {
    // The API accepts a partial update. Recheck the field immediately before the write.
    const current = await findProduct(id);
    if (!matches(current, entry) || !isEmpty(current.imageUrl)) return false;
    await readApi(`/products/${id}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ imageUrl }),
    });
  } else {
    const updated = await prisma.product.updateMany({
      where: { id, name, color, imageUrl: "" },
      data: { imageUrl },
    });
    if (updated.count !== 1) return false;
  }
  const stored = await findProduct(id);
  if (stored?.imageUrl !== imageUrl) throw new Error(`Product ${id} did not retain the saved image.`);
  return true;
}

async function run() {
  const manifests = positionals.length ? positionals : [new URL("./data/product-images.json", import.meta.url)];
  const entries = new Map();
  for (const manifest of manifests) {
    const parsed = JSON.parse(await readFile(manifest, "utf8"));
    for (const entry of parsed) {
      if (!Number.isSafeInteger(entry.id) || entry.id < 1 || typeof entry.name !== "string" || !entry.name.trim()
        || (entry.color !== null && typeof entry.color !== "string") || new URL(entry.imageUrl).protocol !== "https:") {
        throw new Error(`Invalid image record for product ${entry.id}.`);
      }
      const previous = entries.get(entry.id);
      if (previous && (!matches(previous, entry) || previous.imageUrl !== entry.imageUrl)) {
        throw new Error(`Conflicting image records for product ${entry.id}.`);
      }
      entries.set(entry.id, entry);
    }
  }

  let token;
  if (options.apply && options["via-api"]) token = await getAdminToken();
  const summary = { ready: 0, updated: 0, existing: 0, mismatch: 0, failed: 0 };
  const queue = entries.values();
  const products = prisma && new Map((await prisma.product.findMany({
    where: { id: { in: [...entries.keys()] } },
    select,
  })).map(product => [product.id, product]));
  async function processProducts() {
    for (const entry of queue) {
      try {
        const product = products ? products.get(entry.id) : await findProduct(entry.id);
        if (!matches(product, entry)) {
          summary.mismatch++;
          console.log(`${entry.id} skipped (catalog identity mismatch)`);
        } else if (!isEmpty(product.imageUrl)) {
          summary.existing++;
        } else if (!(await imageLoads(entry.imageUrl))) {
          summary.failed++;
          console.log(`${entry.id} skipped (storefront could not render the image)`);
        } else if (!options.apply) {
          summary.ready++;
        } else if (await applyImage(entry, token)) {
          summary.updated++;
          console.log(`${entry.id} updated`);
        } else {
          summary.mismatch++;
          console.log(`${entry.id} skipped (catalog changed during the run)`);
        }
      } catch (error) {
        summary.failed++;
        console.log(`${entry.id} skipped (${error.errorCode || error.code || error.message.split("\n").filter(Boolean).at(-1)})`);
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, processProducts));
  console.log(JSON.stringify(summary));
  if (summary.failed || summary.mismatch) process.exitCode = 1;
}

try {
  await run();
} catch (error) {
  console.error(error.errorCode || error.code || error.message.split("\n").filter(Boolean).at(-1));
  process.exitCode = 1;
} finally {
  await prisma?.$disconnect();
}

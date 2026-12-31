import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { prisma } from "../src/clients/prisma.client.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_SEARCH_CSV = path.resolve(
  __dirname,
  "../../ml-service/data/NaiveBayesRegex_TimKiemThongMinh.csv",
);

const VALID_INTENTS = new Set(["tim_kiem_san_pham", "ngoai_pham_vi"]);

/** Parse một dòng CSV hỗ trợ dấu ngoặc kép (RFC 4180). */
export function parseCsvLine(line) {
  const fields = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

export function loadSearchSamplesFromCsv(csvPath = DEFAULT_SEARCH_CSV) {
  if (!fs.existsSync(csvPath)) {
    throw new Error(`Không tìm thấy tệp CSV mẫu tìm kiếm: ${csvPath}`);
  }
  const raw = fs.readFileSync(csvPath, "utf8").replace(/^\uFEFF/, "");
  const lines = raw.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];

  const header = parseCsvLine(lines[0]).map((col) => col.trim().toLowerCase());
  const textIdx = header.indexOf("text");
  const intentIdx = header.indexOf("intent");
  if (textIdx === -1 || intentIdx === -1) {
    throw new Error("Tệp CSV thiếu cột 'text' hoặc 'intent'.");
  }

  const seen = new Set();
  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const text = String(cols[textIdx] ?? "").trim();
    const intent = String(cols[intentIdx] ?? "").trim();
    if (!text || !VALID_INTENTS.has(intent) || seen.has(text)) continue;
    seen.add(text);
    rows.push({ text, intent });
  }
  return rows;
}

export async function seedSearchSamples(client = prisma, csvPath = DEFAULT_SEARCH_CSV) {
  const rows = loadSearchSamplesFromCsv(csvPath);
  let inserted = 0;
  const CHUNK_SIZE = 500;
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    const res = await client.searchSample.createMany({
      data: rows.slice(i, i + CHUNK_SIZE),
      skipDuplicates: true,
    });
    inserted += res.count;
  }

  const totalSearchSamples = await client.searchSample.count();
  return {
    csvRowsParsed: rows.length,
    newlyInserted: inserted,
    totalSearchSamples,
  };
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  seedSearchSamples(prisma)
    .then((summary) => {
      console.log("[SEED SEARCH] Hoàn tất:", JSON.stringify(summary, null, 2));
    })
    .catch((error) => {
      console.error("[SEED SEARCH] Thất bại:", error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

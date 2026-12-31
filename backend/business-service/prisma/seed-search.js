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

// Giống normalize_for_model của ML: bỏ dấu, dấu câu và gộp khoảng trắng.
export function normalizeSearchText(text) {
  return String(text)
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}_\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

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

  const seen = new Map();
  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const text = String(cols[textIdx] ?? "").trim();
    const intent = String(cols[intentIdx] ?? "").trim();
    const normalized = normalizeSearchText(text);
    if (!normalized || !VALID_INTENTS.has(intent)) continue;
    if (seen.has(normalized)) {
      if (seen.get(normalized) !== intent) {
        throw new Error(`Mẫu tìm kiếm có nhãn mâu thuẫn tại dòng ${i + 1}: ${text}`);
      }
      continue;
    }
    seen.set(normalized, intent);
    rows.push({ text, intent });
  }
  return rows;
}

export async function seedSearchSamples(
  client = prisma,
  csvPath = DEFAULT_SEARCH_CSV,
  { replace = false } = {},
) {
  const rows = loadSearchSamplesFromCsv(csvPath);
  if (replace && rows.length === 0) {
    throw new Error("Không thể thay thế dữ liệu tìm kiếm bằng CSV rỗng.");
  }
  const writeSamples = async (db) => {
    let removed = 0;
    if (replace) removed = (await db.searchSample.deleteMany({})).count;
    let inserted = 0;
    const CHUNK_SIZE = 500;
    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      const res = await db.searchSample.createMany({
        data: rows.slice(i, i + CHUNK_SIZE),
        skipDuplicates: true,
      });
      inserted += res.count;
    }

    return {
      csvRowsParsed: rows.length,
      newlyInserted: inserted,
      totalSearchSamples: await db.searchSample.count(),
      ...(replace ? { removedSearchSamples: removed } : {}),
    };
  };
  // Prisma transaction client không có $transaction: dùng giao dịch của bên gọi.
  return replace && typeof client.$transaction === "function"
    ? client.$transaction(writeSamples)
    : writeSamples(client);
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  // --replace là thao tác chủ động để loại mẫu cũ; mặc định vẫn chỉ thêm mẫu.
  seedSearchSamples(prisma, DEFAULT_SEARCH_CSV, {
    replace: process.argv.includes("--replace"),
  })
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

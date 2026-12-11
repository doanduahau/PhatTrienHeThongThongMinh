import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { prisma } from "../src/clients/prisma.client.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_SEARCH_CSV = path.resolve(
  __dirname,
  "../../ml-service/data/nb_regex(TimKiemThongMinh).csv",
);

const VALID_INTENTS = new Set(["tim_kiem_san_pham", "ngoai_pham_vi"]);

export const DEFAULT_KEYWORD_TAGS = [
  // game_cs2_valorant
  { keyword: "fps", tagSlug: "game_cs2_valorant" },
  { keyword: "valorant", tagSlug: "game_cs2_valorant" },
  { keyword: "cs2", tagSlug: "game_cs2_valorant" },
  { keyword: "bắn súng", tagSlug: "game_cs2_valorant" },
  // game_moba
  { keyword: "moba", tagSlug: "game_moba" },
  { keyword: "lol", tagSlug: "game_moba" },
  { keyword: "liên minh", tagSlug: "game_moba" },
  // van_phong_lam_viec
  { keyword: "văn phòng", tagSlug: "van_phong_lam_viec" },
  { keyword: "làm việc", tagSlug: "van_phong_lam_viec" },
  { keyword: "im lặng", tagSlug: "van_phong_lam_viec" },
  // setup_cong_thai_hoc
  { keyword: "công thái học", tagSlug: "setup_cong_thai_hoc" },
  { keyword: "ergo", tagSlug: "setup_cong_thai_hoc" },
  { keyword: "chống mỏi", tagSlug: "setup_cong_thai_hoc" },
  // setup_toi_gian_minimalism
  { keyword: "tối giản", tagSlug: "setup_toi_gian_minimalism" },
  { keyword: "minimal", tagSlug: "setup_toi_gian_minimalism" },
  // setup_rgb
  { keyword: "rgb", tagSlug: "setup_rgb" },
  { keyword: "đèn led", tagSlug: "setup_rgb" },
  // ket_noi_khong_day
  { keyword: "không dây", tagSlug: "ket_noi_khong_day" },
  { keyword: "wireless", tagSlug: "ket_noi_khong_day" },
  // ket_noi_da_thiet_bi
  { keyword: "đa thiết bị", tagSlug: "ket_noi_da_thiet_bi" },
  { keyword: "bluetooth", tagSlug: "ket_noi_da_thiet_bi" },
  { keyword: "tri-mode", tagSlug: "ket_noi_da_thiet_bi" },
  // am_thanh
  { keyword: "âm thanh", tagSlug: "am_thanh" },
  { keyword: "chống ồn", tagSlug: "am_thanh" },
  { keyword: "tai nghe", tagSlug: "am_thanh" },
  // dieu_khien_chuot_ban_phim
  { keyword: "chuột bàn phím", tagSlug: "dieu_khien_chuot_ban_phim" },
  { keyword: "bộ gear", tagSlug: "dieu_khien_chuot_ban_phim" },
];

/** Parse một dòng CSV hỗ trợ dấu ngoặc kép (RFC 4180). */
function parseCsvLine(line) {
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

  const keywordRes = await client.keywordTag.createMany({
    data: DEFAULT_KEYWORD_TAGS,
    skipDuplicates: true,
  });

  const [totalSearchSamples, totalKeywordTags] = await Promise.all([
    client.searchSample.count(),
    client.keywordTag.count(),
  ]);
  return {
    csvRowsParsed: rows.length,
    newlyInserted: inserted,
    totalSearchSamples,
    newlyInsertedKeywordTags: keywordRes.count,
    totalKeywordTags,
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

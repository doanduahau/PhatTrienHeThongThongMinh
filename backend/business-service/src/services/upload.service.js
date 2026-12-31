import crypto from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

const EXT_BY_MIME = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

let client = null;
export const UPLOAD_DIR = fileURLToPath(new URL("../../uploads/", import.meta.url));

const getClient = () => {
  if (!env.supabaseUrl || !env.supabaseServiceKey) {
    throw new AppError("Chưa cấu hình Supabase Storage (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)!", {
      status: "503",
      httpStatus: 503,
    });
  }
  if (!client) {
    client = createClient(env.supabaseUrl, env.supabaseServiceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
};

export const uploadImage = async (file, publicBaseUrl = `http://localhost:${env.port}`) => {
  const imagePath = `products/${crypto.randomUUID()}.${EXT_BY_MIME[file.mimetype]}`;

  if (!env.supabaseUrl || !env.supabaseServiceKey) {
    await mkdir(path.join(UPLOAD_DIR, "products"), { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, imagePath), file.buffer, { flag: "wx" });
    const url = new URL(`/uploads/${imagePath}`, env.publicApiUrl || publicBaseUrl).href;
    return { url, source: "upload", path: imagePath, size: file.size, contentType: file.mimetype };
  }

  const storage = getClient().storage.from(env.supabaseBucket);

  const { error } = await storage.upload(imagePath, file.buffer, {
    contentType: file.mimetype,
    upsert: false,
  });
  if (error) {
    console.error("[UPLOAD] Supabase Storage lỗi:", error.message);
    throw new AppError("Upload ảnh lên storage thất bại!", { status: "502", httpStatus: 502 });
  }

  const { data } = storage.getPublicUrl(imagePath);
  return { url: data.publicUrl, source: "upload", path: imagePath, size: file.size, contentType: file.mimetype };
};

import { Prisma } from "@prisma/client";
import { prisma } from "../clients/prisma.client.js";

export const PRODUCT_VIEW_LIMIT = 100;
export const PRODUCT_VIEW_RETENTION_DAYS = 30;
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

// Use the same policy for immediate per-user cleanup and scheduled global cleanup.
export const pruneProductViews = async (client = prisma, userId = null) => {
  const scope = userId === null ? Prisma.empty : Prisma.sql`WHERE user_id = ${userId}`;
  return client.$executeRaw`
    WITH ranked AS (
      SELECT id, updated_at,
             ROW_NUMBER() OVER (
               PARTITION BY user_id ORDER BY updated_at DESC, id DESC
             ) AS position
      FROM product_views
      ${scope}
    )
    DELETE FROM product_views
    WHERE id IN (
      SELECT id FROM ranked
      WHERE updated_at < CURRENT_TIMESTAMP - ${PRODUCT_VIEW_RETENTION_DAYS} * INTERVAL '1 day'
         OR position > ${PRODUCT_VIEW_LIMIT}
    )
  `;
};

export const startProductViewCleanup = () => {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await pruneProductViews();
    } catch (error) {
      console.error("Product view cleanup failed:", error.message);
    } finally {
      running = false;
    }
  };
  void run();
  const timer = setInterval(() => void run(), CLEANUP_INTERVAL_MS);
  timer.unref();
  return () => clearInterval(timer);
};

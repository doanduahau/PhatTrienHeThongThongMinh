import "dotenv/config";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { randomUUID } from "node:crypto";
import { prisma } from "../src/clients/prisma.client.js";
import { pruneProductViews } from "../src/services/product-view-retention.service.js";
import { recordView } from "../src/services/product.service.js";

after(async () => prisma.$disconnect());

// Opt-in integration test: the temporary table shadows the real table on one connection.
test("retention expires old views and keeps the latest 100 products per user", {
  skip: process.env.TEST_RETENTION_DB !== "1",
}, async () => {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`
      CREATE TEMP TABLE product_views (
        id INT PRIMARY KEY, user_id INT, product_id INT, view_count INT,
        updated_at TIMESTAMP
      ) ON COMMIT DROP
    `;
    await tx.$executeRaw`
      INSERT INTO product_views
      SELECT n, 1, n, 1, CURRENT_TIMESTAMP - n * INTERVAL '1 minute'
      FROM generate_series(1, 105) n
    `;
    await tx.$executeRaw`
      INSERT INTO product_views VALUES
        (201, 2, 1, 10, CURRENT_TIMESTAMP - INTERVAL '31 days'),
        (202, 2, 2, 1, CURRENT_TIMESTAMP - INTERVAL '30 days'),
        (203, 2, 3, 1, CURRENT_TIMESTAMP - INTERVAL '29 days')
    `;

    assert.equal(await pruneProductViews(tx, 1), 5);
    const kept = await tx.$queryRaw`SELECT id FROM product_views WHERE user_id = 1 ORDER BY id`;
    assert.deepEqual(kept.map((row) => row.id), Array.from({ length: 100 }, (_, i) => i + 1));
    const untouched = await tx.$queryRaw`SELECT id FROM product_views WHERE user_id = 2`;
    assert.equal(untouched.length, 3);

    assert.equal(await pruneProductViews(tx), 1);
    const active = await tx.$queryRaw`SELECT id FROM product_views WHERE user_id = 2 ORDER BY id`;
    assert.deepEqual(active.map((row) => row.id), [202, 203]);
    assert.equal(await pruneProductViews(tx), 0);

    // A newly viewed product takes the oldest product's place immediately.
    await tx.$executeRaw`INSERT INTO product_views VALUES (106, 1, 106, 1, CURRENT_TIMESTAMP)`;
    assert.equal(await pruneProductViews(tx, 1), 1);
    const newest = await tx.$queryRaw`SELECT id FROM product_views WHERE user_id = 1 ORDER BY id`;
    assert.equal(newest.length, 100);
    assert.equal(newest.some((row) => row.id === 106), true);
    assert.equal(newest.some((row) => row.id === 100), false);
  }, { timeout: 30000 });
});

test("viewing an expired product starts a new count instead of reviving old views", {
  skip: process.env.TEST_RETENTION_DB !== "1",
}, async () => {
  const rollback = new Error("rollback retention fixture");
  const originalTransaction = prisma.$transaction;
  try {
    await originalTransaction.call(prisma, async (tx) => {
      const product = await tx.product.findFirst({ where: { isActive: true }, select: { id: true } });
      assert.ok(product, "An active catalog product is required");
      const suffix = randomUUID();
      const user = await tx.user.create({
        data: { username: `retention_${suffix}`, email: `${suffix}@example.test`, password: "unused-test-fixture" },
      });
      await tx.productView.create({
        data: { userId: user.id, productId: product.id, viewCount: 42, updatedAt: new Date(Date.now() - 31 * 86400000) },
      });
      prisma.$transaction = async (callback) => callback(tx);
      assert.equal((await recordView(user.id, product.id)).viewCount, 1);
      assert.equal((await recordView(user.id, product.id)).viewCount, 2);
      throw rollback;
    }, { timeout: 30000 });
    assert.fail("Fixture must roll back");
  } catch (error) {
    if (error !== rollback) throw error;
  } finally {
    prisma.$transaction = originalTransaction;
  }
});

/**
 * Fires parallel reservation requests against low-stock inventory.
 * Expect exactly one 201 and the rest 409 when run against SKU with 1 available unit.
 *
 * Usage:
 *   PRODUCT_ID=... WAREHOUSE_ID=... npm run test:concurrency
 */
import "dotenv/config";

const baseUrl = process.env.BASE_URL ?? "http://localhost:3000";
const productId = process.env.PRODUCT_ID;
const warehouseId = process.env.WAREHOUSE_ID;
const parallel = Number(process.env.PARALLEL ?? 10);

if (!productId || !warehouseId) {
  console.error("Set PRODUCT_ID and WAREHOUSE_ID environment variables.");
  process.exit(1);
}

async function reserveOnce() {
  const response = await fetch(`${baseUrl}/api/reservations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId, warehouseId, quantity: 1 }),
  });

  const body = (await response.json()) as { error?: string };
  return { status: response.status, error: body.error };
}

async function main() {
  const results = await Promise.all(Array.from({ length: parallel }, () => reserveOnce()));
  const success = results.filter((r) => r.status === 201).length;
  const conflict = results.filter((r) => r.status === 409).length;

  console.log(`Parallel requests: ${parallel}`);
  console.log(`201 Created: ${success}`);
  console.log(`409 Conflict: ${conflict}`);
  console.log(results);

  if (success !== 1) {
    process.exitCode = 1;
    console.error("Expected exactly one successful reservation.");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.reservation.deleteMany();
  await prisma.stock.deleteMany();
  await prisma.product.deleteMany();
  await prisma.warehouse.deleteMany();

  const warehouses = await Promise.all([
    prisma.warehouse.create({
      data: { name: "East Coast Hub", code: "WH-EAST" },
    }),
    prisma.warehouse.create({
      data: { name: "West Coast Hub", code: "WH-WEST" },
    }),
    prisma.warehouse.create({
      data: { name: "Central Fulfillment", code: "WH-CENTRAL" },
    }),
  ]);

  const products = await Promise.all([
    prisma.product.create({
      data: { name: "Wireless Headphones", sku: "SKU-HEADPHONES" },
    }),
    prisma.product.create({
      data: { name: "Mechanical Keyboard", sku: "SKU-KEYBOARD" },
    }),
    prisma.product.create({
      data: { name: "USB-C Dock", sku: "SKU-DOCK" },
    }),
    prisma.product.create({
      data: { name: "4K Monitor", sku: "SKU-MONITOR" },
    }),
  ]);

  const stockMatrix: Array<{ productIndex: number; warehouseIndex: number; totalUnits: number }> =
    [
      { productIndex: 0, warehouseIndex: 0, totalUnits: 25 },
      { productIndex: 0, warehouseIndex: 1, totalUnits: 12 },
      { productIndex: 0, warehouseIndex: 2, totalUnits: 1 },
      { productIndex: 1, warehouseIndex: 0, totalUnits: 40 },
      { productIndex: 1, warehouseIndex: 2, totalUnits: 18 },
      { productIndex: 2, warehouseIndex: 1, totalUnits: 30 },
      { productIndex: 2, warehouseIndex: 2, totalUnits: 8 },
      { productIndex: 3, warehouseIndex: 0, totalUnits: 6 },
      { productIndex: 3, warehouseIndex: 1, totalUnits: 4 },
    ];

  for (const entry of stockMatrix) {
    await prisma.stock.create({
      data: {
        productId: products[entry.productIndex].id,
        warehouseId: warehouses[entry.warehouseIndex].id,
        totalUnits: entry.totalUnits,
        reservedUnits: 0,
      },
    });
  }

  console.log("Seed complete:");
  console.log(`  ${products.length} products`);
  console.log(`  ${warehouses.length} warehouses`);
  console.log(`  ${stockMatrix.length} stock rows`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

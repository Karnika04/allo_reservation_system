import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { availableUnits } from "@/lib/stock";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      orderBy: { name: "asc" },
      include: {
        stocks: {
          include: {
            warehouse: {
              select: { id: true, name: true, code: true },
            },
          },
        },
      },
    });

    const payload = products.map((product) => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      warehouses: product.stocks.map((stock) => ({
        warehouse: stock.warehouse,
        totalUnits: stock.totalUnits,
        reservedUnits: stock.reservedUnits,
        availableUnits: availableUnits(stock.totalUnits, stock.reservedUnits),
      })),
    }));

    return NextResponse.json({ products: payload });
  } catch (error) {
    return jsonError(error);
  }
}

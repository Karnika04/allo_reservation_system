import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    const warehouses = await prisma.warehouse.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true },
    });

    return NextResponse.json({ warehouses });
  } catch (error) {
    return jsonError(error);
  }
}

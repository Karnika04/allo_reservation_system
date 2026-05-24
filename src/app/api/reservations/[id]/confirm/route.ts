import { NextResponse } from "next/server";
import { confirmReservation } from "@/lib/reservations";
import { jsonError } from "@/lib/http";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const reservation = await confirmReservation(id);
    return NextResponse.json({ reservation });
  } catch (error) {
    return jsonError(error);
  }
}

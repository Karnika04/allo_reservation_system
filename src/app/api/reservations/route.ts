import { NextResponse } from "next/server";
import { createReservationSchema } from "@/lib/validation";
import { createReservation } from "@/lib/reservations";
import { jsonError } from "@/lib/http";

export async function POST(request: Request) {
  try {
    const body = createReservationSchema.parse(await request.json());
    const reservation = await createReservation(body);

    return NextResponse.json({ reservation }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}

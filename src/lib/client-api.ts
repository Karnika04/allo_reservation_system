import type { ApiErrorBody, ProductListing, ReservationDetail } from "@/types/api";

async function parseJson<T>(response: Response): Promise<T> {
  const data = (await response.json()) as T;
  if (!response.ok) {
    const body = data as ApiErrorBody;
    throw new Error(body.error ?? "Request failed");
  }
  return data;
}

export async function fetchProducts(): Promise<ProductListing[]> {
  const data = await parseJson<{ products: ProductListing[] }>(
    await fetch("/api/products", { cache: "no-store" }),
  );
  return data.products;
}

export async function createReservation(input: {
  productId: string;
  warehouseId: string;
  quantity: number;
}): Promise<ReservationDetail> {
  const data = await parseJson<{ reservation: ReservationDetail }>(
    await fetch("/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
  return data.reservation;
}

export async function fetchReservation(id: string): Promise<ReservationDetail> {
  const data = await parseJson<{ reservation: ReservationDetail }>(
    await fetch(`/api/reservations/${id}`, { cache: "no-store" }),
  );
  return data.reservation;
}

export async function confirmReservation(id: string): Promise<ReservationDetail> {
  const data = await parseJson<{ reservation: ReservationDetail }>(
    await fetch(`/api/reservations/${id}/confirm`, { method: "POST" }),
  );
  return data.reservation;
}

export async function releaseReservation(id: string): Promise<ReservationDetail> {
  const data = await parseJson<{ reservation: ReservationDetail }>(
    await fetch(`/api/reservations/${id}/release`, { method: "POST" }),
  );
  return data.reservation;
}

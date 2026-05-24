"use client";

import { useCallback, useEffect, useState } from "react";
import { CountdownTimer } from "@/components/CountdownTimer";
import {
  confirmReservation,
  fetchReservation,
  releaseReservation,
} from "@/lib/client-api";
import type { ReservationDetail } from "@/types/api";

type ReservationCheckoutProps = {
  reservationId: string;
};

export function ReservationCheckout({ reservationId }: ReservationCheckoutProps) {
  const [reservation, setReservation] = useState<ReservationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<"confirm" | "release" | null>(null);

  const loadReservation = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchReservation(reservationId);
      setReservation(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reservation");
    } finally {
      setLoading(false);
    }
  }, [reservationId]);

  useEffect(() => {
    void loadReservation();
  }, [loadReservation]);

  async function handleConfirm() {
    if (!reservation) return;
    setActionLoading("confirm");
    setError(null);

    try {
      const updated = await confirmReservation(reservation.id);
      setReservation(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to confirm reservation");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleRelease() {
    if (!reservation) return;
    setActionLoading("release");
    setError(null);

    try {
      const updated = await releaseReservation(reservation.id);
      setReservation(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to cancel reservation");
    } finally {
      setActionLoading(null);
    }
  }

  if (loading) {
    return <p className="text-slate-600">Loading reservation...</p>;
  }

  if (!reservation) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        {error ?? "Reservation not found"}
      </div>
    );
  }

  const isPending = reservation.status === "PENDING";
  const expired = new Date(reservation.expiresAt).getTime() <= Date.now();
  const actionsDisabled = !isPending || actionLoading !== null;

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900">Reservation</h2>
        <dl className="mt-4 grid gap-3 text-sm text-slate-700">
          <div>
            <dt className="text-slate-500">Reservation ID</dt>
            <dd className="font-mono text-xs break-all">{reservation.id}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Product</dt>
            <dd className="font-medium">{reservation.product.name}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Warehouse</dt>
            <dd className="font-medium">
              {reservation.warehouse.name} ({reservation.warehouse.code})
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Quantity</dt>
            <dd className="font-medium">{reservation.quantity}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Status</dt>
            <dd className="font-semibold uppercase tracking-wide">{reservation.status}</dd>
          </div>
        </dl>

        {isPending ? (
          <div className="mt-4">
            <CountdownTimer
              expiresAt={reservation.expiresAt}
              onExpired={() => {
                setError("Reservation has expired");
              }}
            />
          </div>
        ) : null}
      </section>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={actionsDisabled || expired}
          onClick={handleConfirm}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {actionLoading === "confirm" ? "Confirming..." : "Confirm Purchase"}
        </button>

        <button
          type="button"
          disabled={actionsDisabled}
          onClick={handleRelease}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {actionLoading === "release" ? "Cancelling..." : "Cancel Reservation"}
        </button>
      </div>
    </div>
  );
}

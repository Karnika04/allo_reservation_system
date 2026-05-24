"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createReservation, fetchProducts } from "@/lib/client-api";
import type { ProductListing } from "@/types/api";

type ReserveTarget = {
  productId: string;
  warehouseId: string;
  productName: string;
};

export function ProductCatalog() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reserving, setReserving] = useState<ReserveTarget | null>(null);

  useEffect(() => {
    fetchProducts()
      .then(setProducts)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleReserve(target: ReserveTarget) {
    setError(null);
    setReserving(target);

    try {
      const reservation = await createReservation({
        productId: target.productId,
        warehouseId: target.warehouseId,
        quantity: 1,
      });
      router.push(`/reservations/${reservation.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reserve stock");
    } finally {
      setReserving(null);
    }
  }

  if (loading) {
    return <p className="text-slate-600">Loading products...</p>;
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      {products.map((product) => (
        <article
          key={product.id}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <header className="mb-4 border-b border-slate-100 pb-3">
            <h2 className="text-lg font-semibold text-slate-900">{product.name}</h2>
            <p className="text-sm text-slate-500">SKU: {product.sku}</p>
          </header>

          <ul className="space-y-3">
            {product.warehouses.map((row) => {
              const isReserving =
                reserving?.productId === product.id &&
                reserving.warehouseId === row.warehouse.id;
              const outOfStock = row.availableUnits <= 0;

              return (
                <li
                  key={row.warehouse.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-slate-800">{row.warehouse.name}</p>
                    <p className="text-sm text-slate-500">{row.warehouse.code}</p>
                    <p className="mt-1 text-sm text-slate-700">
                      Available:{" "}
                      <span className="font-semibold">{row.availableUnits}</span> /{" "}
                      {row.totalUnits}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={outOfStock || reserving !== null}
                    onClick={() =>
                      handleReserve({
                        productId: product.id,
                        warehouseId: row.warehouse.id,
                        productName: product.name,
                      })
                    }
                    className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {isReserving ? "Reserving..." : outOfStock ? "Out of stock" : "Reserve"}
                  </button>
                </li>
              );
            })}
          </ul>
        </article>
      ))}
    </div>
  );
}

import { ProductCatalog } from "@/components/ProductCatalog";

export default function HomePage() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10">
      <header className="mb-8">
        <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
          Inventory Reservation
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">Products</h1>
        <p className="mt-2 text-slate-600">
          Reserve stock temporarily during checkout. Reservations expire after 10 minutes.
        </p>
      </header>

      <ProductCatalog />

      <footer className="mt-10 text-sm text-slate-500">
        Built for concurrent-safe ecommerce checkout demos.
      </footer>
    </main>
  );
}

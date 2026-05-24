import Link from "next/link";
import { ReservationCheckout } from "@/components/ReservationCheckout";

type ReservationPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ReservationPage({ params }: ReservationPageProps) {
  const { id } = await params;

  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl px-4 py-10">
      <Link href="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
        ← Back to products
      </Link>

      <header className="mb-8 mt-4">
        <h1 className="text-3xl font-bold text-slate-900">Checkout</h1>
        <p className="mt-2 text-slate-600">Confirm or cancel your reservation before it expires.</p>
      </header>

      <ReservationCheckout reservationId={id} />
    </main>
  );
}

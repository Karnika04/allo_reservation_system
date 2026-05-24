import { Prisma, ReservationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  InsufficientStockError,
  NotFoundError,
  ReservationConflictError,
  ReservationExpiredError,
} from "@/lib/errors";
import { availableUnits } from "@/lib/stock";

const RESERVATION_TTL_MS = 10 * 60 * 1000;

type LockedStockRow = {
  id: string;
  totalUnits: number;
  reservedUnits: number;
};

type TransactionClient = Prisma.TransactionClient;

/** Lazy expiry: release expired PENDING reservations before new work. */
export async function releaseExpiredPendingReservations(
  tx: TransactionClient,
): Promise<void> {
  const expired = await tx.reservation.findMany({
    where: {
      status: ReservationStatus.PENDING,
      expiresAt: { lt: new Date() },
    },
    select: {
      id: true,
      productId: true,
      warehouseId: true,
      quantity: true,
    },
  });

  for (const reservation of expired) {
    await tx.stock.update({
      where: {
        productId_warehouseId: {
          productId: reservation.productId,
          warehouseId: reservation.warehouseId,
        },
      },
      data: {
        reservedUnits: { decrement: reservation.quantity },
      },
    });

    await tx.reservation.update({
      where: { id: reservation.id },
      data: { status: ReservationStatus.RELEASED },
    });
  }
}

async function lockStockRow(
  tx: TransactionClient,
  productId: string,
  warehouseId: string,
): Promise<LockedStockRow> {
  const rows = await tx.$queryRaw<LockedStockRow[]>`
    SELECT id, "totalUnits", "reservedUnits"
    FROM "Stock"
    WHERE "productId" = ${productId} AND "warehouseId" = ${warehouseId}
    FOR UPDATE
  `;

  const stock = rows[0];
  if (!stock) {
    throw new NotFoundError("Stock");
  }

  return stock;
}

export async function createReservation(input: {
  productId: string;
  warehouseId: string;
  quantity: number;
}) {
  const { productId, warehouseId, quantity } = input;
  const expiresAt = new Date(Date.now() + RESERVATION_TTL_MS);

  return prisma.$transaction(async (tx) => {
    await releaseExpiredPendingReservations(tx);

    const stock = await lockStockRow(tx, productId, warehouseId);

    if (availableUnits(stock.totalUnits, stock.reservedUnits) < quantity) {
      throw new InsufficientStockError();
    }

    await tx.stock.update({
      where: { id: stock.id },
      data: { reservedUnits: { increment: quantity } },
    });

    return tx.reservation.create({
      data: {
        productId,
        warehouseId,
        quantity,
        expiresAt,
        status: ReservationStatus.PENDING,
      },
      include: {
        product: { select: { id: true, name: true, sku: true } },
        warehouse: { select: { id: true, name: true, code: true } },
      },
    });
  });
}

export async function confirmReservation(reservationId: string) {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({
      where: { id: reservationId },
    });

    if (!reservation) {
      throw new NotFoundError("Reservation");
    }

    if (reservation.status === ReservationStatus.CONFIRMED) {
      throw new ReservationConflictError("Reservation is already confirmed");
    }

    if (reservation.status === ReservationStatus.RELEASED) {
      throw new ReservationConflictError("Reservation has already been released");
    }

    if (reservation.expiresAt <= new Date()) {
      throw new ReservationExpiredError();
    }

    // Lock stock before mutating inventory counts.
    await lockStockRow(tx, reservation.productId, reservation.warehouseId);

    await tx.stock.update({
      where: {
        productId_warehouseId: {
          productId: reservation.productId,
          warehouseId: reservation.warehouseId,
        },
      },
      data: {
        totalUnits: { decrement: reservation.quantity },
        reservedUnits: { decrement: reservation.quantity },
      },
    });

    return tx.reservation.update({
      where: { id: reservationId },
      data: { status: ReservationStatus.CONFIRMED },
      include: {
        product: { select: { id: true, name: true, sku: true } },
        warehouse: { select: { id: true, name: true, code: true } },
      },
    });
  });
}

export async function releaseReservation(reservationId: string) {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({
      where: { id: reservationId },
    });

    if (!reservation) {
      throw new NotFoundError("Reservation");
    }

    if (reservation.status === ReservationStatus.CONFIRMED) {
      throw new ReservationConflictError("Cannot release a confirmed reservation");
    }

    if (reservation.status === ReservationStatus.RELEASED) {
      throw new ReservationConflictError("Reservation has already been released");
    }

    await lockStockRow(tx, reservation.productId, reservation.warehouseId);

    await tx.stock.update({
      where: {
        productId_warehouseId: {
          productId: reservation.productId,
          warehouseId: reservation.warehouseId,
        },
      },
      data: {
        reservedUnits: { decrement: reservation.quantity },
      },
    });

    return tx.reservation.update({
      where: { id: reservationId },
      data: { status: ReservationStatus.RELEASED },
      include: {
        product: { select: { id: true, name: true, sku: true } },
        warehouse: { select: { id: true, name: true, code: true } },
      },
    });
  });
}

export async function getReservationById(reservationId: string) {
  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: {
      product: { select: { id: true, name: true, sku: true } },
      warehouse: { select: { id: true, name: true, code: true } },
    },
  });

  if (!reservation) {
    throw new NotFoundError("Reservation");
  }

  return reservation;
}

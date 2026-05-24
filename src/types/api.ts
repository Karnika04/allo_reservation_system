export type WarehouseSummary = {
  id: string;
  name: string;
  code: string;
};

export type ProductStock = {
  warehouse: WarehouseSummary;
  totalUnits: number;
  reservedUnits: number;
  availableUnits: number;
};

export type ProductListing = {
  id: string;
  name: string;
  sku: string;
  warehouses: ProductStock[];
};

export type ReservationStatus = "PENDING" | "CONFIRMED" | "RELEASED";

export type ReservationDetail = {
  id: string;
  productId: string;
  warehouseId: string;
  quantity: number;
  status: ReservationStatus;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  product: { id: string; name: string; sku: string };
  warehouse: WarehouseSummary;
};

export type ApiErrorBody = {
  error: string;
  details?: unknown;
};

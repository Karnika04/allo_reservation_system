export function availableUnits(totalUnits: number, reservedUnits: number): number {
  return totalUnits - reservedUnits;
}

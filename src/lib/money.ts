import Decimal from "decimal.js";

export { Decimal as Decimal };

export function centsToDisplay(cents: Decimal | number): string {
  if (cents instanceof Decimal) {
    return cents.toFixed(2);
  }
  return (cents / 100).toFixed(2);
}

export function displayToCents(display: number): Decimal {
  return new Decimal(display).times(100);
}

export function toDecimal(value: number | string | Decimal): Decimal {
  if (value instanceof Decimal) return value;
  if (typeof value === "number") return new Decimal(value);
  return new Decimal(value);
}

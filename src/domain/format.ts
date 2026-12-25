const oneDecimal = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false });

/** Tek ondalıklı Türkçe gösterim: 70 → "70,0", 18.46 → "18,5" */
export function formatDecimal(value: number): string {
  return oneDecimal.format(value);
}

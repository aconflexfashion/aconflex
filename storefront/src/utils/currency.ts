/**
 * Format integer minor units (paisa) into clean PKR currency display.
 */
export function formatPKR(amountCents: number): string {
  const whole = Math.round(amountCents / 100);
  return `PKR ${whole.toLocaleString('en-PK')}`;
}

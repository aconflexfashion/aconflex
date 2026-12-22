export function formatPKR(amountCents: number): string {
  const whole = Math.round(amountCents / 100);
  return `PKR ${whole.toLocaleString('en-PK')}`;
}

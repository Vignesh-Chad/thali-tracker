/** Indian number formatting (1,900 · 1,20,000). */
const intFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const oneDp = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });

export const fmtKcal = (n) => intFmt.format(Math.round(n || 0));
/** Grams: one decimal under 10 g, whole numbers above. */
export const fmtG = (n) => (Math.abs(n) < 10 ? oneDp : intFmt).format(n || 0);
export const fmtNum = (n) => oneDp.format(n || 0);

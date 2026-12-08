// Prices are added up in kobo (whole numbers) because decimals like 0.1 + 0.2
// give rounding errors in JavaScript. Convert back to naira only at the end.

export const toKobo = (amount) => Math.round(Number(amount) * 100);

export const fromKobo = (kobo) => kobo / 100;

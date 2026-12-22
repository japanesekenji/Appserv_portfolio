const TWO = new Intl.NumberFormat('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const WHOLE = new Intl.NumberFormat('en-PH');

/** Money is whole centavos everywhere in the demos, so no figure is ever a rounded float. 123450 -> "1,234.50" */
export const amount = (centavos: number) => TWO.format(centavos / 100);

export const peso = (centavos: number) =>
  `${centavos < 0 ? '\u2212' : ''}\u20b1${amount(Math.abs(centavos))}`;

export const qty = (value: number) => WHOLE.format(value);

/** The VAT inside a VAT-inclusive price: price x 12 / 112, to the centavo. */
export const vatInside = (centavos: number) => Math.round((centavos * 12) / 112);

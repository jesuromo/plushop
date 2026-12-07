// Keeps only the digits, up to a maximum length.
export const keepDigits = (value, maxLength) => value.replace(/\D/g, '').slice(0, maxLength);

export const formatPhone = (digits) =>
  digits.replace(/^(\d{1,3})(\d{1,3})?(\d+)?$/, (_, first, second, third) =>
    [first, second, third].filter(Boolean).join(' '),
  );

export const formatCardNumber = (value) =>
  value
    .replace(/\D/g, '')
    .slice(0, 19)
    .replace(/(.{4})/g, '$1 ')
    .trim();

export function formatExpiry(value) {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export const formatMoney = ({ amountInCents, currency }) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency, maximumFractionDigits: 0 }).format(
    amountInCents / 100,
  );

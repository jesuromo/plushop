import { detectBrand, isValidCardNumber, isValidExpiry } from './card';

// A whole number of units, at least one and no more than the stock.
export const isValidQuantity = (quantity, stock) =>
  Number.isInteger(quantity) && quantity >= 1 && quantity <= stock;

// Returns an object with one message per invalid field. An empty object means the data is valid.
export function validateCheckout(card, form) {
  const errors = {};
  if (!isValidCardNumber(card.number)) errors.number = 'Enter a valid card number';
  else if (!detectBrand(card.number)) errors.number = 'Only Visa and MasterCard are accepted';
  if (!isValidExpiry(card.expiry)) errors.expiry = 'Use MM/YY, not expired';
  if (!/^\d{3}$/.test(card.cvc)) errors.cvc = '3 digits';
  if (!card.holder.trim()) errors.holder = 'Required';
  if (!form.name.trim()) errors.name = 'Required';
  else if (/\d/.test(form.name)) errors.name = 'Numbers are not allowed';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = 'Enter a valid email';
  if (!/^\d{7,15}$/.test(form.phone)) errors.phone = 'Enter 7 to 15 digits';
  if (!form.address.trim()) errors.address = 'Required';
  if (!form.city.trim()) errors.city = 'Required';
  return errors;
}

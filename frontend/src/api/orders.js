import { API_URL } from '../config';
import { send } from './http';

const post = (path, body) => send(`${API_URL}${path}`, { method: 'POST', body: JSON.stringify(body) });

export const createCustomer = (customer) => post('/customers', customer);
export const createOrder = (order) => post('/orders', order);
export const createTransaction = (orderId, cardToken) =>
  post(`/orders/${orderId}/transactions`, { cardToken });
export const fetchTransaction = (transactionId) => send(`${API_URL}/transactions/${transactionId}`);

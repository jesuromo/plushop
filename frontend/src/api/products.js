import { API_URL } from '../config';
import { send } from './http';

export const fetchProducts = () => send(`${API_URL}/products`);

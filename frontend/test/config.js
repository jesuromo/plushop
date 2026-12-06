// Replaces src/config.js in the tests: the real one reads import.meta.env, which only Vite understands.
export const API_URL = 'http://api.test';
export const GATEWAY_URL = 'http://gateway.test';
export const GATEWAY_PUBLIC_KEY = 'pub_test_key';

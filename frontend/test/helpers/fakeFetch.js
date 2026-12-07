// A fetch response. Without a body, reading the JSON fails, like a response that is not JSON.
export const respond = (ok, body) => ({
  ok,
  json: () => (body === undefined ? Promise.reject(new Error('no json')) : Promise.resolve(body)),
});

// Replaces fetch with one that always answers the given response.
export const mockFetch = (ok, body) => {
  global.fetch = jest.fn().mockResolvedValue(respond(ok, body));
};

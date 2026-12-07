import { createMemoryHistory, createRouter } from 'vue-router';

// A router that keeps its history in memory, already on the given address.
export async function fakeRouter(address = '/', component = { render: () => null }) {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component }] });
  router.push(address);
  await router.isReady();
  return router;
}

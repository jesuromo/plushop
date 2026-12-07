import { createRouter, createWebHistory } from 'vue-router';
import ShopPage from './pages/ShopPage.vue';

// One page. The result of a payment is shown at /?transaction=<id>
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: ShopPage },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

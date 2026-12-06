import { createApp } from 'vue';
import App from './App.vue';
import { store } from './store';
import './styles/base.css';
import './styles/layout.css';
import './styles/products.css';
import './styles/form.css';
import './styles/summary.css';
import './styles/overlay.css';

createApp(App).use(store).mount('#app');

import '../css/app.css';
import axios from 'axios';
import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { CartProvider } from '@/Contexts/CartContext';
import { StartBuildingProvider } from '@/Contexts/StartBuildingContext';

window.axios = axios;
window.axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';

const appName = import.meta.env.VITE_APP_NAME || 'XpertBuilds';

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob('./Pages/**/*.jsx'),
        ),
    setup({ el, App, props }) {
        const root = createRoot(el);
        root.render(
            <App {...props}>
                {({ Component, key, props: pageProps }) => (
                    <CartProvider>
                        <StartBuildingProvider>
                            <Component {...pageProps} key={key} />
                        </StartBuildingProvider>
                    </CartProvider>
                )}
            </App>
        );
    },
    progress: {
        color: '#2563eb',
    },
});


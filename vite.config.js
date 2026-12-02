import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    // Mantenemos el prefijo REACT_APP_ de las variables de .env (además del estándar VITE_).
    envPrefix: ['VITE_', 'REACT_APP_'],
    server: { port: 3000, open: false },
    preview: { port: 3000 },
    build: {
        outDir: 'build', // mismo nombre que antes: el script `npm run hostinger` lo empaqueta
        chunkSizeWarningLimit: 700,
    },
    test: {
        environment: 'jsdom',
        include: ['src/**/*.test.{js,jsx}'],
    },
});

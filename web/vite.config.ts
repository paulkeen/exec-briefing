import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// The backend port comes from the root .env (defaults to 4700) so the dev
// proxy points at wherever the API is actually listening.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '..', '');
  const apiPort = env.PORT || '4700';
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 4701,
      proxy: {
        '/api': {
          target: `http://localhost:${apiPort}`,
          changeOrigin: true,
        },
      },
    },
  };
});

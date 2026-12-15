import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import contactHandler from './api/contact.js';
import chatHandler from './api/chat.js';

function localContactApiPlugin() {
  return {
    name: 'local-contact-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      for (const [key, value] of Object.entries(env)) {
        if (!(key in process.env)) process.env[key] = value;
      }

      server.middlewares.use('/api/contact', (req, res, next) => {
        if (req.url && req.url !== '/' && req.url !== '') return next();
        return contactHandler(req, res);
      });

      server.middlewares.use('/api/chat', (req, res, next) => {
        if (req.url && req.url !== '/' && req.url !== '') return next();
        return chatHandler(req, res);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localContactApiPlugin()],
});

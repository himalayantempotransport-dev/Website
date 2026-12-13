import { defineConfig, loadEnv } from 'vite';
import handler from './netlify/functions/send-quote.mjs';

function syncServerEnv(mode) {
  const env = loadEnv(mode, process.cwd(), '');
  Object.assign(process.env, env);
}

export default defineConfig(({ mode }) => {
  syncServerEnv(mode);

  return {
    plugins: [
      {
        name: 'local-netlify-functions',
        configureServer(server) {
          server.middlewares.use('/.netlify/functions/send-quote', async (req, res) => {
            try {
              // Reload .env on request so changes to .env take effect without restarting Vite.
              syncServerEnv(mode);
              const chunks = [];
              for await (const chunk of req) {
                chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
              }
              const body = Buffer.concat(chunks);
              const url = new URL(req.originalUrl || '/.netlify/functions/send-quote', 'http://localhost');
              const webReq = new Request(url, {
                method: req.method,
                headers: req.headers,
                body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
              });
              const webRes = await handler(webReq);
              res.statusCode = webRes.status;
              webRes.headers.forEach((value, key) => res.setHeader(key, value));
              res.end(Buffer.from(await webRes.arrayBuffer()));
            } catch (error) {
              console.error('Local function middleware error:', error);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: false, error: 'Local function execution failed.' }));
            }
          });
        },
      },
    ],
  };
});

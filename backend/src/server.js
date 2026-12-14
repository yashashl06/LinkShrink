import { loadConfig } from './config/env.js';
import { JsonUrlStore } from './storage/jsonStore.js';
import { createApp } from './app.js';

async function startServer() {
  const config = loadConfig();
  const store = new JsonUrlStore(config.dataFile);
  await store.init();

  const app = createApp({ store, config });

  app.listen(config.port, () => {
    console.log(`LinkShrink backend listening on ${config.baseUrl} (port ${config.port})`);
    console.log(`Persisting URLs to ${config.dataFile}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start LinkShrink backend:', error);
  process.exit(1);
});

import 'dotenv/config';
import { getEnvConfig } from './config/env.js';
import { createApp } from './app.js';

const config = getEnvConfig();
const { app } = createApp({ config });

app.listen(config.port, '0.0.0.0', () => {
  console.log(`ThinkStep AI backend listening on http://0.0.0.0:${config.port}`);
});

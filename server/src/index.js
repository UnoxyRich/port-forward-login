import { env } from "./config/env.js";
import { createApp } from "./app.js";

const app = createApp({ upstreamOrigin: env.upstreamOrigin, withBootstrap: true });

app.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port}`);
});

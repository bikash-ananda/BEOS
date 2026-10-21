const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port");
}

async function start() {
  const [{ createServer }, { default: next }] = await Promise.all([
    import("node:http"),
    import("next"),
  ]);
  const app = next({ dev: false, dir: __dirname });
  const handle = app.getRequestHandler();
  await app.prepare();
  createServer((request, response) => handle(request, response)).listen(port);
}

void start().catch((error) => {
  console.error("Failed to start the Mitra Next.js server:", error);
  process.exit(1);
});

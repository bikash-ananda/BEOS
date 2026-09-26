const { createServer } = require("node:http");
const next = require("next");

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port");
}

const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    createServer((request, response) => handle(request, response)).listen(port);
  })
  .catch((error) => {
    console.error("Failed to start the Mitra Next.js server:", error);
    process.exit(1);
  });

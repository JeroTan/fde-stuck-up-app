import net from "node:net";
import { PORT } from "./server-file.mjs";

const HOST = "127.0.0.1";

const probe = net.createServer();
probe.once("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `\nPort ${PORT} is already in use. Close the other app using it, then run the command again.\n` +
        `Stuck Candidates always uses http://${HOST}:${PORT} so connected agents keep working.\n`,
    );
    process.exit(1);
  }
  throw err;
});
probe.once("listening", () => probe.close());
probe.listen(PORT, HOST);

import net from "node:net";

const HOST = "127.0.0.1";
const PORT = 4321;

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

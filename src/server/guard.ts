export function rejectNonLocal(request: Request) {
  const port = new URL(request.url).port;
  const hosts = ["127.0.0.1", "localhost"].map((name) => `${name}:${port}`);
  const origin = request.headers.get("origin");
  if (
    !port ||
    !hosts.includes(request.headers.get("host") ?? "") ||
    (origin !== null && !hosts.some((host) => origin === `http://${host}`))
  ) {
    return Response.json(
      { message: "Open this app from its local address on this computer." },
      { status: 403 },
    );
  }
}

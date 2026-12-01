export function GET(request: Request) {
  return Response.json(request.headers.get("sec-gpc") === "1", {
    headers: {
      "Cache-Control": "private, no-store",
      Vary: "Sec-GPC",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

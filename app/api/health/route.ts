import { connectDB } from "@/lib/db";

export async function GET() {
  const start = Date.now();

  try {
    await connectDB();
  } catch (error) {
    // The reason stays in the server log: a connection error can name hosts and users.
    console.error({ severity: "ERROR", event: "HEALTH_CHECK_FAILED", error });
    return Response.json(
      { status: "error" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const latency = Date.now() - start;

  return Response.json(
    {
      status: "ok",
      latency,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

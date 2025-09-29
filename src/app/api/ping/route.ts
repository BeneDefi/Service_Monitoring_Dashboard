export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url") || "https://starmint.onrender.com/";

  const start = Date.now();
  try {
    const res = await fetch(url, { cache: "no-store" });
    const latency = Date.now() - start;

    return Response.json({
      ok: res.ok,
      status: res.status,
      statusText: res.statusText,
      latency,
      date: new Date().toISOString(),
      url,
    });
  } catch (err: any) {
    const latency = Date.now() - start;
    return Response.json(
      {
        ok: false,
        status: 0,
        statusText: err?.message || "Network error",
        latency,
        date: new Date().toISOString(),
        url,
      },
      { status: 200 }
    );
  }
}
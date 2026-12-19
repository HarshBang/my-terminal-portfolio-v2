import { handleChatRequest } from "./_shared/chatCore.mjs";

export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    const body = await req.json();
    const clientIp =
      req.headers.get("x-nf-client-connection-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";

    const result = await handleChatRequest({
      question: body?.question,
      history: body?.history,
      clientIp,
      isServerless: true,
    });

    return new Response(JSON.stringify(result.body), {
      status: result.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Netlify chat handler error:", err);
    return new Response(
      JSON.stringify({ error: "bad_request", fallback: true }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
};

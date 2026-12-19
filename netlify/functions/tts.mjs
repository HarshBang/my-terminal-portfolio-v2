import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    const body = await req.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const rateNum = typeof body?.rate === "number" ? body.rate : 1.35;

    if (!text || text.length > 1000) {
      return new Response("Invalid text", { status: 400 });
    }

    const percentDelta = Math.round((rateNum - 1) * 100);
    const rateStr = `${percentDelta >= 0 ? "+" : ""}${percentDelta}%`;

    const tts = new MsEdgeTTS();
    await tts.setMetadata(
      "en-IN-PrabhatNeural",
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );

    const { audioStream } = tts.toStream(text, { rate: rateStr });
    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(chunk);
    }
    tts.close();

    const audioBuffer = Buffer.concat(chunks);
    return new Response(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Edge TTS error:", error);
    return new Response("TTS generation failed", { status: 500 });
  }
};

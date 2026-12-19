import http from "node:http";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

const PORT = 3001;

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method !== "POST" || req.url !== "/api/tts") {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }

  try {
    const bodyChunks = [];
    for await (const chunk of req) {
      bodyChunks.push(chunk);
    }
    const body = JSON.parse(Buffer.concat(bodyChunks).toString("utf-8"));
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const rateNum = typeof body?.rate === "number" ? body.rate : 1.35;

    if (!text || text.length > 1000) {
      res.writeHead(400);
      res.end("Invalid text");
      return;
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
    res.writeHead(200, {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-store",
    });
    res.end(audioBuffer);
  } catch (err) {
    console.error("Local Edge TTS error:", err);
    res.writeHead(500);
    res.end("TTS failed");
  }
});

server.listen(PORT, () => {
  console.log(`[dev-tts] Edge TTS listening on http://localhost:${PORT}/api/tts`);
});

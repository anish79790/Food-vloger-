import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);

// Dedicated v1beta Gemini TTS client (required for speechMetadata + speechConfig on SDK 3.x)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// In-memory LRU audio cache so repeated vendor/vlogger dialogues play instantaneously
const MAX_TTS_CACHE = 160;
const ttsCache = new Map<string, string>();
let quotaCooldownUntil = 0;

function parseRetrySeconds(message: string): number {
  const secMatch = message.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (secMatch) {
    const val = Number(secMatch[1]);
    if (Number.isFinite(val) && val > 0) return val;
  }
  const waitMatch = message.match(/retry in\s+(?:(\d+)h)?(?:(\d+)m)?(\d+)/i);
  if (waitMatch) {
    const h = Number(waitMatch[1] || 0);
    const m = Number(waitMatch[2] || 0);
    const s = Number(waitMatch[3] || 0);
    const total = h * 3600 + m * 60 + s;
    if (total > 0) return total;
  }
  return 60;
}

function isQuotaError(msg: string): boolean {
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    /quota exceeded|rate[- ]limit/i.test(msg)
  );
}

function setCachedTts(key: string, base64Wav: string) {
  if (ttsCache.has(key)) {
    ttsCache.delete(key);
  } else if (ttsCache.size >= MAX_TTS_CACHE) {
    const oldest = ttsCache.keys().next().value;
    if (oldest) ttsCache.delete(oldest);
  }
  ttsCache.set(key, base64Wav);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Expressive Gemini 3.8 Flash Lite TTS route for street-food dialogues & banter
  app.post('/api/tts', async (req, res) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const rawStyle = typeof req.body?.style === 'string' ? req.body.style.trim() : '';
      const rawVoice = typeof req.body?.voiceName === 'string' ? req.body.voiceName.trim() : 'Puck';

      if (!rawText) {
        res.status(400).json({ error: 'Missing dialogue text' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in server environment',
        });
        return;
      }

      // Clean vocal-burst markup tags so flash-lite reads dialogue cleanly
      const text = rawText
        .replace(/<\/?(?:laugh|gasp|breath)>/gi, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 420);
      if (!text) {
        res.status(400).json({ error: 'Missing dialogue text' });
        return;
      }

      const voiceName = ALLOWED_VOICES.has(rawVoice) ? rawVoice : 'Puck';
      const style = (
        rawStyle ||
        'Natural warm Indian conversational voice speaking Hinglish with lively street expression, authentic rhythm, and genuine human emotion'
      ).slice(0, 220);

      const cacheKey = `${voiceName}|${style}|${text}`;
      const cached = ttsCache.get(cacheKey);
      if (cached) {
        res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
        return;
      }

      const now = Date.now();
      if (now < quotaCooldownUntil) {
        const retryAfterSeconds = Math.max(1, Math.ceil((quotaCooldownUntil - now) / 1000));
        res.status(429).json({
          error:
            'Voice quota limit reached temporarily. Check Settings > Secrets for a paid API key or retry later.',
          code: 429,
          retryAfterSeconds,
        });
        return;
      }

      const speechPart: Record<string, unknown> = {
        text,
        speechMetadata: {
          style,
        },
      };

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [speechPart as never],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: 'Gemini TTS returned no audio data' });
        return;
      }

      setCachedTts(cacheKey, base64Audio);
      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav', cached: false });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'TTS generation failed';
      if (isQuotaError(msg)) {
        const retryAfterSeconds = parseRetrySeconds(msg);
        // Pause repeated upstream calls during cooldown (cap client wait window cleanly)
        quotaCooldownUntil = Date.now() + Math.min(retryAfterSeconds, 600) * 1000;
        console.warn(`[api/tts] quota limit reached; pausing upstream TTS for ${Math.min(retryAfterSeconds, 600)}s`);
        res.status(429).json({
          error:
            'Voice quota limit reached. Select a billing-enabled API key in Settings > Secrets or retry later.',
          code: 429,
          retryAfterSeconds,
        });
        return;
      }
      console.error('[api/tts] error:', msg);
      res.status(502).json({ error: msg });
    }
  });

  // Dev: mount Vite middleware cleanly; Prod: serve static built dist/
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

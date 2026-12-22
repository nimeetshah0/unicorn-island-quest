/* =====================================================================
   Generate studio-quality Gemini 3.8 Flash TTS cutscene voice-overs
   into compact AAC .m4a files under public/audio/cutscenes/.
   Usage: node scripts/generate_cutscene_voices.mjs [--force]
   Auth: GEMINI_API_KEY env var OR gcloud OAuth + x-goog-user-project
   (never logs tokens or API keys).
   ===================================================================== */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CUTSCENE_VOICE_SCRIPTS } from '../src/data/story.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/audio/cutscenes');
const MODEL = 'gemini-3.8-flash-tts';
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const FORCE = process.argv.includes('--force');
const USER_PROJECT = process.env.GCLOUD_PROJECT || 'gen-lang-client-0249732374';

function getAuthHeaders() {
  if (process.env.GEMINI_API_KEY) {
    return {
      'Content-Type': 'application/json',
      'x-goog-api-key': process.env.GEMINI_API_KEY,
    };
  }
  const token = execFileSync('gcloud', ['auth', 'print-access-token'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    'x-goog-user-project': USER_PROJECT,
  };
}

function tryFetchProjectApiKey() {
  try {
    const raw = execFileSync(
      'gcloud',
      ['services', 'api-keys', 'list', `--project=${USER_PROJECT}`, '--format=value(name)'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
    ).trim();
    const names = raw.split('\n').filter(Boolean);
    for (const keyName of names) {
      const keyStr = execFileSync(
        'gcloud',
        ['services', 'api-keys', 'get-key-string', keyName, '--format=value(keyString)'],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
      ).trim();
      if (keyStr) return keyStr;
    }
  } catch {
    // ignore
  }
  return null;
}

function extractAudioBase64(json) {
  if (json?.output_audio?.data) return json.output_audio.data;
  const steps = Array.isArray(json?.steps) ? json.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const st = steps[i];
    if (st?.type !== 'model_output' || !Array.isArray(st.content)) continue;
    for (let j = st.content.length - 1; j >= 0; j--) {
      const c = st.content[j];
      if (c?.type === 'audio' && c?.data) return c.data;
    }
  }
  return null;
}

async function synthesizeOne(item, headers) {
  const body = {
    model: MODEL,
    input: [
      {
        type: 'user_input',
        content: [
          {
            type: 'text',
            text: item.text,
            annotations: [{ type: 'speech_metadata', style: item.style }],
          },
        ],
      },
    ],
    response_format: { type: 'audio', mime_type: 'audio/wav' },
    generation_config: {
      speech_config: [{ voice: item.voice }],
    },
  };

  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const data = await res.json();
      const b64 = extractAudioBase64(data);
      if (!b64) {
        throw new Error(`No audio data returned for ${item.id}`);
      }
      return Buffer.from(b64, 'base64');
    }
    const errText = await res.text();
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      const waitMs = 1500 * attempt;
      console.warn(`  Retry ${attempt}/2 for ${item.id} (HTTP ${res.status}), waiting ${waitMs}ms...`);
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    const err = new Error(`HTTP ${res.status} for ${item.id}: ${errText.slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  let headers = getAuthHeaders();
  let usedApiKeyFallback = false;

  console.log(`Generating ${CUTSCENE_VOICE_SCRIPTS.length} Gemini 3.8 Flash TTS clips into ${OUT_DIR}...`);

  for (const item of CUTSCENE_VOICE_SCRIPTS) {
    const outPath = path.join(OUT_DIR, `${item.id}.m4a`);
    if (!FORCE && fs.existsSync(outPath) && fs.statSync(outPath).size > 4000) {
      console.log(`  [skip] ${item.id}.m4a (${fs.statSync(outPath).size} bytes)`);
      continue;
    }

    let wavBuf;
    try {
      wavBuf = await synthesizeOne(item, headers);
    } catch (e) {
      if (!process.env.GEMINI_API_KEY && !usedApiKeyFallback && (e.status === 401 || e.status === 403)) {
        const keyStr = tryFetchProjectApiKey();
        if (keyStr) {
          console.log('  Switching to project API key auth...');
          usedApiKeyFallback = true;
          headers = { 'Content-Type': 'application/json', 'x-goog-api-key': keyStr };
          wavBuf = await synthesizeOne(item, headers);
        } else {
          throw e;
        }
      } else {
        throw e;
      }
    }

    const tmpWav = path.join(os.tmpdir(), `ui_tts_${item.id}.wav`);
    fs.writeFileSync(tmpWav, wavBuf);
    execFileSync('/usr/bin/afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '48000', tmpWav, outPath], {
      stdio: 'pipe',
    });
    fs.unlinkSync(tmpWav);

    const outSize = fs.statSync(outPath).size;
    if (outSize < 4000) {
      throw new Error(`Generated file too small: ${item.id}.m4a (${outSize} bytes)`);
    }
    console.log(`  [ok] ${item.id}.m4a (${item.voice} · ${Math.round(outSize / 1024)} KB)`);
  }

  console.log('All cutscene voice-overs generated successfully!');
}

main().catch((err) => {
  console.error('TTS generation failed:', err.message);
  process.exit(1);
});

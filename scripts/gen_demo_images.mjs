import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const OUT_DIR = '/home/z/my-project/public/demo';
fs.mkdirSync(OUT_DIR, { recursive: true });

// Each item: filename, prompt, size (z-ai supported size), jpeg quality
const JOBS = [
  {
    filename: 'asset-skyline.jpg',
    size: '1344x768', // closest supported landscape to 16:9 (1.75 vs 1.778)
    prompt:
      'Cinematic aerial drone shot of a sprawling modern city skyline at dawn, warm golden first light washing across glass skyscrapers, soft low mist drifting between towers, gentle lens flare from the rising sun, rich film still aesthetic, anamorphic, high dynamic range, photorealistic, 16:9 widescreen composition, fine grain, professional color grading',
  },
  {
    filename: 'asset-aria.jpg',
    size: '864x1152', // closest supported portrait to 4:5 (0.75 vs 0.8)
    prompt:
      'Cinematic close-up portrait of a young Asian woman performer lit by soft window light at dawn, moody warm golden tones, shallow depth of field, delicate catchlight in eyes, gentle film grain, anamorphic film still aesthetic, photorealistic skin texture, professional color grading, vertical 4:5 composition',
  },
  {
    filename: 'asset-product.jpg',
    size: '1024x1024',
    prompt:
      'Premium product hero shot of a luxury perfume bottle resting on a dark glossy turntable, dramatic studio lighting from above, vibrant violet accent rim light outlining the bottle, crisp macro detail on glass and liquid, clean dark gradient background, subtle reflection, high-end commercial photography, 1:1 square composition, photorealistic, sharp focus',
  },
  {
    filename: 'performer-aria.jpg',
    size: '1024x1024',
    prompt:
      'Professional corporate headshot portrait of a confident Asian woman in her late 20s, neutral soft grey studio background, soft beauty dish lighting, friendly warm genuine smile, natural makeup, wearing an elegant simple top, sharp focus on eyes, 1:1 square, high resolution, professional photography',
  },
  {
    filename: 'performer-marcus.jpg',
    size: '1024x1024',
    prompt:
      'Professional corporate headshot portrait of a friendly man in his 30s with short dark hair and light stubble, neutral soft grey studio background, soft beauty dish lighting, confident approachable expression, wearing a dark casual shirt, sharp focus on eyes, 1:1 square, high resolution, professional photography',
  },
  {
    filename: 'performer-lena.jpg',
    size: '1024x1024',
    prompt:
      'Professional headshot portrait of an East Asian woman in a recording studio setting, a large studio microphone softly blurred in the foreground background, warm dim ambient lighting with subtle bokeh, confident creative expression, wearing stylish modern clothing, sharp focus on face, 1:1 square, professional photography, cinematic mood',
  },
  {
    filename: 'performer-echoes.jpg',
    size: '1024x1024',
    prompt:
      'Moody promotional photograph of an indie rock band of four musicians standing together in a dimly lit rehearsal space, warm amber stage lighting cutting through haze, exposed brick wall and tangled cables in background, each member with distinct indie style, cinematic film grain, 1:1 square composition, professional music promo photography, high contrast',
  },
];

async function generateOne(zai, job) {
  const outPath = path.join(OUT_DIR, job.filename);
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 1024) {
    const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
    console.log(`-> Skipping existing ${job.filename} (${kb} KB)`);
    return { filename: job.filename, path: outPath, bytes: fs.statSync(outPath).size };
  }
  console.log(`-> Generating ${job.filename} (${job.size})`);
  const t0 = Date.now();
  const response = await zai.images.generations.create({
    prompt: job.prompt,
    size: job.size,
  });
  if (!response?.data?.[0]?.base64) {
    throw new Error('No base64 image returned from API');
  }
  const pngBuffer = Buffer.from(response.data[0].base64, 'base64');
  // Convert to JPEG with sharp, quality 90
  const jpgBuffer = await sharp(pngBuffer)
    .flatten({ background: '#000000' })
    .jpeg({ quality: 90, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toBuffer();
  fs.writeFileSync(outPath, jpgBuffer);
  const kb = (jpgBuffer.length / 1024).toFixed(1);
  console.log(`   ok saved ${job.filename} (${kb} KB) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  return { filename: job.filename, path: outPath, bytes: jpgBuffer.length };
}

async function main() {
  const zai = await ZAI.create();
  const results = [];
  for (let i = 0; i < JOBS.length; i++) {
    const job = JOBS[i];
    let attempt = 0;
    let lastErr;
    let done = false;
    while (attempt < 3 && !done) {
      attempt++;
      try {
        const r = await generateOne(zai, job);
        results.push(r);
        done = true;
      } catch (e) {
        lastErr = e;
        console.error(`   attempt ${attempt} failed: ${e.message}`);
        await new Promise((res) => setTimeout(res, 1500 * attempt));
      }
    }
    if (!done) {
      throw new Error(`Failed to generate ${job.filename} after retries: ${lastErr?.message}`);
    }
  }
  console.log('\n=== Summary ===');
  for (const r of results) {
    console.log(`${r.filename}: ${(r.bytes / 1024).toFixed(1)} KB`);
  }
}

main().catch((e) => {
  console.error('FATAL:', e);
  process.exit(1);
});

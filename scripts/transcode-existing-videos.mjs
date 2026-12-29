import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PORTFOLIO_ROOT = resolve(__dirname, '..');
const OUTPUT_DIR = join(PORTFOLIO_ROOT, 'frontend', 'public', 'videos');

const MAX_MP4_BYTES = 3.5 * 1024 * 1024; // 3.5 MB
const MIN_POSTER_BYTES = 15 * 1024; // 15 KB

const TARGETS = [
  {
    name: 'opendesk',
    posterAt: 10,
    segments: [
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\open-desk\\userguide\\videos\\perfect-flows\\04_admin_room_management_and_pricing.mp4',
        start: 3,
        duration: 13,
      },
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\open-desk\\userguide\\videos\\perfect-flows\\06_book_room_and_print_receipt.mp4',
        start: 4,
        duration: 13,
      },
    ],
  },
  {
    name: 'niro',
    posterAt: 5,
    segments: [
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\niro\\niro-full-walkthrough.mp4',
        start: 12,
        duration: 13,
      },
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\niro\\niro-full-walkthrough.mp4',
        start: 78,
        duration: 13,
      },
    ],
  },
  {
    name: 'qff-26-qtc',
    posterAt: 3,
    segments: [
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\qtc\\qiskit-fall-fest\\recordings\\qff-full-demo.mp4',
        start: 4,
        duration: 13,
      },
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\qtc\\qtc-website\\recordings\\qtc-full-demo.mp4',
        start: 8,
        duration: 13,
      },
    ],
  },
  {
    name: 'sge',
    posterAt: 5,
    segments: [
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\SEG\\test-results\\recordings\\admin-marches-short-fr.mp4',
        start: 4,
        duration: 25,
      },
    ],
  },
];

function probeVideo(filePath) {
  const raw = execFileSync(
    'ffprobe',
    [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,codec_name,r_frame_rate:format=duration',
      '-of', 'json',
      filePath,
    ],
    { encoding: 'utf8' }
  );
  const parsed = JSON.parse(raw);
  const stream = parsed.streams?.[0] ?? {};
  return {
    width: Number(stream.width),
    height: Number(stream.height),
    codec: stream.codec_name ?? 'unknown',
    fps: stream.r_frame_rate ?? 'unknown',
    duration: Number(parsed.format?.duration ?? 0),
  };
}

function buildNormalizeFilter(width, height) {
  const aspect = width / height;
  const is16x9 = Math.abs(aspect - 16 / 9) < 0.02;
  if (is16x9) {
    return 'scale=1280:720:flags=lanczos,fps=30,setsar=1,setpts=PTS-STARTPTS';
  }
  return 'scale=1280:720:force_original_aspect_ratio=decrease:flags=lanczos,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=#0b0f19,fps=30,setsar=1,setpts=PTS-STARTPTS';
}

function encodeTarget(target, crf) {
  const outMp4 = join(OUTPUT_DIR, `${target.name}.mp4`);
  const args = ['-y'];

  const filterChains = [];
  const concatInputs = [];

  target.segments.forEach((seg, idx) => {
    if (!existsSync(seg.input)) {
      throw new Error(`Missing source video: ${seg.input}`);
    }
    const meta = probeVideo(seg.input);
    const filter = buildNormalizeFilter(meta.width, meta.height);
    args.push('-ss', String(seg.start), '-t', String(seg.duration), '-i', seg.input);
    if (target.segments.length === 1) {
      filterChains.push(`[0:v]${filter}[vout]`);
    } else {
      filterChains.push(`[${idx}:v]${filter}[v${idx}]`);
      concatInputs.push(`[v${idx}]`);
    }
  });

  if (target.segments.length > 1) {
    filterChains.push(`${concatInputs.join('')}concat=n=${target.segments.length}:v=1:a=0[vout]`);
  }

  args.push(
    '-filter_complex', filterChains.join(';'),
    '-map', '[vout]',
    '-c:v', 'libx264',
    '-profile:v', 'main',
    '-preset', 'medium',
    '-crf', String(crf),
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-an',
    outMp4
  );

  execFileSync('ffmpeg', args, { stdio: 'inherit' });
  return outMp4;
}

function extractPoster(mp4Path, posterPath, timestampSeconds) {
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-ss', String(timestampSeconds),
      '-i', mp4Path,
      '-vframes', '1',
      '-c:v', 'libwebp',
      '-quality', '84',
      posterPath,
    ],
    { stdio: 'inherit' }
  );
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB (${bytes} B)`;
  }
  return `${(bytes / 1024).toFixed(1)} KB (${bytes} B)`;
}

function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true });

  const results = [];

  for (const target of TARGETS) {
    console.log(`\n=== Transcoding ${target.name} (CRF 24) ===`);
    let usedCrf = 24;
    let outMp4 = encodeTarget(target, usedCrf);
    let mp4Size = statSync(outMp4).size;

    if (mp4Size > MAX_MP4_BYTES) {
      console.log(
        `${target.name}.mp4 is ${formatBytes(mp4Size)} (> 3.5 MB). Re-encoding with CRF 26...`
      );
      usedCrf = 26;
      outMp4 = encodeTarget(target, usedCrf);
      mp4Size = statSync(outMp4).size;
    }

    if (mp4Size > MAX_MP4_BYTES) {
      console.log(
        `${target.name}.mp4 is still ${formatBytes(mp4Size)} (> 3.5 MB). Re-encoding with CRF 28...`
      );
      usedCrf = 28;
      outMp4 = encodeTarget(target, usedCrf);
      mp4Size = statSync(outMp4).size;
    }

    const outPoster = join(OUTPUT_DIR, `${target.name}-poster.webp`);
    extractPoster(outMp4, outPoster, target.posterAt);

    const mp4Meta = probeVideo(outMp4);
    const posterMeta = probeVideo(outPoster);
    const posterSize = statSync(outPoster).size;

    results.push({
      name: target.name,
      crf: usedCrf,
      mp4Path: outMp4,
      mp4Meta,
      mp4Size,
      posterPath: outPoster,
      posterMeta,
      posterSize,
    });
  }

  console.log('\n================ VERIFICATION SUMMARY ================');
  let hasError = false;
  for (const r of results) {
    console.log(
      `[MP4]    ${r.name}.mp4 | ${r.mp4Meta.width}x${r.mp4Meta.height} | ${r.mp4Meta.duration.toFixed(2)}s | ${r.mp4Meta.fps} fps | ${r.mp4Meta.codec} | CRF ${r.crf} | ${formatBytes(r.mp4Size)}`
    );
    console.log(
      `[POSTER] ${r.name}-poster.webp | ${r.posterMeta.width}x${r.posterMeta.height} | ${formatBytes(r.posterSize)}`
    );

    if (r.mp4Meta.width !== 1280 || r.mp4Meta.height !== 720) {
      console.error(`ERROR: ${r.name}.mp4 dimensions are not 1280x720!`);
      hasError = true;
    }
    if (r.mp4Size > MAX_MP4_BYTES) {
      console.error(`ERROR: ${r.name}.mp4 exceeds 3.5 MB!`);
      hasError = true;
    }
    if (r.posterMeta.width !== 1280 || r.posterMeta.height !== 720) {
      console.error(`ERROR: ${r.name}-poster.webp dimensions are not 1280x720!`);
      hasError = true;
    }
    if (r.posterSize <= MIN_POSTER_BYTES) {
      console.error(`ERROR: ${r.name}-poster.webp is <= 15 KB!`);
      hasError = true;
    }
  }

  if (hasError) {
    process.exit(1);
  }
  console.log('\nAll 4 videos and 4 posters passed verification.');
}

main();

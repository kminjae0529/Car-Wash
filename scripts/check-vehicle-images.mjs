// vehicle-originals/ 에 넣은 차량 이미지가 docs/VEHICLE_IMAGE_REQUEST.md 의 규격에 맞는지 검사한다.
// 실행: node scripts/check-vehicle-images.mjs [폴더]
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const folder = path.resolve(process.argv[2] ?? path.join(root, 'vehicle-originals'));
const request = await readFile(path.join(root, 'docs/VEHICLE_IMAGE_REQUEST.md'), 'utf8');
const requested = [...request.matchAll(/^\| `([a-z0-9-]+)` \|/gm)].map((match) => match[1]);

async function findProblems(file) {
  const problems = [];
  const { width, height } = await sharp(file).metadata();
  if (width < 1600) problems.push(`가로 ${width}px: 1600px 이상이어야 합니다`);
  if (width / height < 1.3) problems.push('가로형 이미지여야 합니다');

  const size = 400;
  const { data, info } = await sharp(file)
    .resize({ width: size })
    .flatten({ background: '#fff' })
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const isCar = (x, y) => {
    const i = (y * info.width + x) * info.channels;
    return Math.min(data[i], data[i + 1], data[i + 2]) < 235;
  };
  let left = info.width;
  let right = -1;
  let border = 0;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      if (!isCar(x, y)) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      if (x < 2 || y < 2 || x >= info.width - 2 || y >= info.height - 2) border += 1;
    }
  }
  if (right < 0) return [...problems, '차가 보이지 않습니다'];
  if (border > 8) {
    problems.push('배경이 흰색이나 투명이 아니거나, 차가 화면 끝에 닿아 있습니다');
  } else {
    const share = Math.round(((right - left + 1) / info.width) * 100);
    if (share < 60 || share > 95) problems.push(`차가 화면 폭의 ${share}%: 60~95%여야 합니다`);
  }
  return problems;
}

const files = (await readdir(folder).catch(() => [])).filter((name) => name.endsWith('.png'));
let failed = 0;
for (const name of files.sort()) {
  const id = name.slice(0, -4);
  const problems = requested.includes(id) ? [] : ['요청서에 없는 파일 이름입니다'];
  try {
    problems.push(...(await findProblems(path.join(folder, name))));
  } catch {
    problems.push('이미지를 읽을 수 없습니다');
  }
  if (problems.length > 0) failed += 1;
  console.log(`${problems.length > 0 ? '실패' : '통과'}  ${name}`);
  for (const problem of problems) console.log(`      - ${problem}`);
}
const missing = requested.filter((id) => !files.includes(`${id}.png`));
console.log(`\n이미지 ${files.length}개 중 ${failed}개 실패, 아직 없는 차 ${missing.length}종`);
if (missing.length > 0) console.log(missing.join(', '));
process.exitCode = failed > 0 ? 1 : 0;

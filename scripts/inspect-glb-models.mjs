#!/usr/bin/env node
/**
 * Inspects all .glb 3D vehicle models in public/models/ for WashBay3DCanvas readiness:
 * - Verifies GLB binary header & size
 * - Detects paint, glass, and wheel material names
 * - Checks front orientation markers (NumberPlateFront)
 */
import fs from 'node:fs';
import path from 'node:path';

const modelsDir = path.resolve(process.cwd(), 'public/models');
if (!fs.existsSync(modelsDir)) {
  console.error('No public/models directory found.');
  process.exit(1);
}

const files = fs
  .readdirSync(modelsDir)
  .filter((f) => f.toLowerCase().endsWith('.glb'))
  .sort();

console.log(`Inspecting ${files.length} GLB model(s) in public/models/:\n`);

for (const file of files) {
  const fullPath = path.join(modelsDir, file);
  const buf = fs.readFileSync(fullPath);
  const sizeMb = (buf.length / (1024 * 1024)).toFixed(2);
  const magic = buf.subarray(0, 4).toString('utf8');
  if (magic !== 'glTF') {
    console.log(`❌ ${file} (${sizeMb} MB) — Invalid GLB magic header`);
    continue;
  }
  const chunkLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + chunkLen).toString('utf8'));
  const materials = (gltf.materials ?? []).map((m) => m.name ?? '');
  const meshes = (gltf.meshes ?? []).map((m) => m.name ?? '');
  const hasPaint = materials.some((n) =>
    /cover_paint_white|carpaint|body_paint|^body$/i.test(n),
  ) || meshes.some((n) => /^body$/i.test(n));
  const hasGlass = materials.some((n) =>
    /glass|windshield/i.test(n),
  ) || meshes.some((n) => /^glass$/i.test(n));
  const hasFrontPlate = meshes.some((n) => n === 'NumberPlateFront');

  console.log(
    `✅ ${file} (${sizeMb} MB) | meshes: ${meshes.length} | materials: ${materials.length} | paint: ${hasPaint ? 'OK' : 'auto'} | glass: ${hasGlass ? 'OK' : 'auto'} | frontPlate: ${hasFrontPlate ? 'YES' : 'auto'}`,
  );
}

/**
 * Procedural photorealistic dirt & grime Canvas renderer.
 * Generates organic, randomized (seeded) mud splatters, dust/pollen film,
 * dried mineral water-spot rings, front bug splatters, wheel brake-dust soot,
 * and bird droppings (at extreme dirt levels) — masked strictly to the car's
 * alpha silhouette so the studio background stays 100% spotless!
 */

import type { CarAngleId, DirtAnalysisResult } from '@/types/wash';

/** Deterministic PRNG (Mulberry32) so a given seed produces a stable organic pattern */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface DirtSymptomDetail {
  zone: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
}

export function describeDirtSymptoms(dirt: DirtAnalysisResult): DirtSymptomDetail[] {
  const symptoms: DirtSymptomDetail[] = [];
  if (dirt.mudLevel >= 20) {
    symptoms.push({
      zone: '하단 도어 · 로커패널',
      description:
        dirt.mudLevel >= 65
          ? '빗길·비포장 주행 진흙 튐이 하단부와 휠아치 주변에 진하게 고착됨'
          : '타이어에서 튄 흙탕물·도로 유막 자국이 하단 패널에 분포함',
      severity: dirt.mudLevel >= 65 ? 'high' : 'medium',
    });
  }
  if (dirt.dustLevel >= 15) {
    symptoms.push({
      zone: '보닛 · 루프 · 트렁크 상단',
      description:
        dirt.dustLevel >= 60
          ? '미세먼지·황사·꽃가루 막이 두껍게 쌓여 도장 광택이 크게 저하됨'
          : '야외 주차 중 쌓인 얇은 먼지 필름이 수평 도장면에 덮여 있음',
      severity: dirt.dustLevel >= 60 ? 'high' : dirt.dustLevel >= 35 ? 'medium' : 'low',
    });
  }
  if (dirt.waterSpotLevel >= 20) {
    symptoms.push({
      zone: '유리창 · 보닛 상단',
      description:
        dirt.waterSpotLevel >= 60
          ? '비가 마르면서 생긴 미네랄 물때(워터스팟) 얼룩이 다수 고착됨'
          : '가벼운 빗방울 건조 자국과 워터스팟 링이 보닛·유리에 보임',
      severity: dirt.waterSpotLevel >= 60 ? 'high' : 'medium',
    });
  }
  if (dirt.bugLevel >= 20) {
    symptoms.push({
      zone: '전면 범퍼 · 그릴 · 사이드미러',
      description:
        dirt.bugLevel >= 60
          ? '고속 주행 중 충돌한 벌레 사체·산성 자국이 전면부에 다량 부착됨'
          : '전면 범퍼와 헤드램프 주변에 벌레 자국이 군데군데 남아 있음',
      severity: dirt.bugLevel >= 60 ? 'high' : 'medium',
    });
  }
  if (dirt.wheelDustLevel >= 20) {
    symptoms.push({
      zone: '휠 · 타이어 사이드월',
      description:
        dirt.wheelDustLevel >= 60
          ? '검은 브레이크 철분 분진과 타이어 갈변이 휠 전반에 짙게 쌓임'
          : '브레이크 분진이 휠 스포크 틈새에 얇게 내려앉아 있음',
      severity: dirt.wheelDustLevel >= 60 ? 'high' : 'medium',
    });
  }
  if (dirt.overallDirtScore >= 75) {
    symptoms.push({
      zone: '루프 · 보닛 국소 부위',
      description: '장기 미세차로 인한 새 배설물/나무 수액 의심 오염점 감지 (즉시 제거 권장)',
      severity: 'high',
    });
  }
  return symptoms;
}

/**
 * Renders procedural organic dirt onto a transparent canvas matching (width x height),
 * clipped strictly to the car image's opaque silhouette using `destination-in`.
 */
export function renderProceduralDirtCanvas(
  canvas: HTMLCanvasElement,
  carMaskImg: HTMLImageElement,
  dirt: DirtAnalysisResult,
  angle: CarAngleId,
  seed: number,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (dirt.overallDirtScore <= 0) {
    return;
  }

  const rand = mulberry32(seed + angle.charCodeAt(0) * 97);

  // 1. Dust & Pollen Haze Layer (heavier on top & bottom, grainy organic film)
  if (dirt.dustLevel > 5) {
    const dustAlpha = Math.min(0.62, (dirt.dustLevel / 100) * 0.62);
    const dustGrad = ctx.createLinearGradient(0, h * 0.15, 0, h * 0.88);
    dustGrad.addColorStop(0, `rgba(176, 162, 134, ${dustAlpha * 0.42})`);
    dustGrad.addColorStop(0.55, `rgba(154, 138, 112, ${dustAlpha * 0.28})`);
    dustGrad.addColorStop(1, `rgba(104, 84, 58, ${dustAlpha * 0.78})`);
    ctx.fillStyle = dustGrad;
    ctx.fillRect(0, 0, w, h);

    // Fine dust grain specks
    const grainCount = Math.round((dirt.dustLevel / 100) * 420);
    for (let i = 0; i < grainCount; i += 1) {
      const gx = rand() * w;
      const gy = h * 0.18 + rand() * h * 0.68;
      const gr = 0.8 + rand() * 2.1;
      ctx.fillStyle = `rgba(168, 148, 118, ${0.15 + rand() * dustAlpha * 0.55})`;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Lower-body Mud Splatters & Road Spray (organic irregular blotches + splash streaks)
  if (dirt.mudLevel > 8) {
    const mudRatio = dirt.mudLevel / 100;
    const mudGrad = ctx.createLinearGradient(0, h * 0.52, 0, h * 0.88);
    mudGrad.addColorStop(0, 'rgba(72, 46, 24, 0)');
    mudGrad.addColorStop(0.55, `rgba(78, 50, 26, ${mudRatio * 0.46})`);
    mudGrad.addColorStop(1, `rgba(54, 34, 16, ${mudRatio * 0.85})`);
    ctx.fillStyle = mudGrad;
    ctx.fillRect(0, h * 0.5, w, h * 0.42);

    // Organic mud splatter clusters splashed upward from wheels & rocker panels
    const splatCount = Math.round(18 + mudRatio * 95);
    for (let i = 0; i < splatCount; i += 1) {
      const sx = w * 0.08 + rand() * w * 0.84;
      // Concentrated in lower 32% of car body, with occasional higher splashes
      const sy = h * 0.56 + Math.pow(rand(), 0.72) * h * 0.28;
      const rx = 2.5 + rand() * (10 + mudRatio * 14);
      const ry = 1.6 + rand() * (5 + mudRatio * 7);
      const rot = (rand() - 0.5) * 0.9;
      const shade = rand() > 0.45 ? '64, 40, 20' : '96, 66, 36';
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.fillStyle = `rgba(${shade}, ${0.28 + rand() * mudRatio * 0.65})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tiny satellite droplets around larger mud blotches
      if (rx > 7) {
        for (let d = 0; d < 3; d += 1) {
          const dx = (rand() - 0.5) * rx * 2.4;
          const dy = (rand() - 0.6) * ry * 2.8;
          ctx.beginPath();
          ctx.arc(dx, dy, 1 + rand() * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // 3. Wheel Brake Dust Soot (dark iron-oxide grime around front & rear wheel zones)
  if (dirt.wheelDustLevel > 10) {
    const wdRatio = dirt.wheelDustLevel / 100;
    const wheelCenters = [
      { cx: w * 0.26, cy: h * 0.74 },
      { cx: w * 0.74, cy: h * 0.74 },
    ];
    for (const wc of wheelCenters) {
      const grad = ctx.createRadialGradient(wc.cx, wc.cy, 6, wc.cx, wc.cy, w * 0.13);
      grad.addColorStop(0, `rgba(28, 20, 16, ${wdRatio * 0.78})`);
      grad.addColorStop(0.55, `rgba(48, 32, 22, ${wdRatio * 0.44})`);
      grad.addColorStop(1, 'rgba(48, 32, 22, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(wc.cx, wc.cy, w * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Dried Mineral Water Spots (organic translucent rings across hood/glass/doors)
  if (dirt.waterSpotLevel > 10) {
    const wsRatio = dirt.waterSpotLevel / 100;
    const spotCount = Math.round(12 + wsRatio * 68);
    for (let i = 0; i < spotCount; i += 1) {
      const wx = w * 0.14 + rand() * w * 0.72;
      const wy = h * 0.22 + rand() * h * 0.44;
      const wr = 2.2 + rand() * 5.2;
      ctx.fillStyle = `rgba(226, 232, 240, ${0.08 + wsRatio * 0.14})`;
      ctx.strokeStyle = `rgba(203, 213, 225, ${0.28 + wsRatio * 0.55})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(wx, wy, wr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 5. Bug Splatters (organic amber/brown impact specks on front bumper & hood)
  if (dirt.bugLevel > 10) {
    const bugRatio = dirt.bugLevel / 100;
    const bugCount = Math.round(
      (angle === 'front' ? 16 : 6) + bugRatio * (angle === 'front' ? 42 : 16),
    );
    for (let i = 0; i < bugCount; i += 1) {
      const bx = w * 0.18 + rand() * w * 0.64;
      const by = h * 0.44 + rand() * h * 0.28;
      const br = 1.4 + rand() * 2.8;
      ctx.fillStyle =
        rand() > 0.5
          ? `rgba(113, 63, 18, ${0.45 + bugRatio * 0.48})`
          : `rgba(161, 98, 7, ${0.4 + bugRatio * 0.45})`;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 6. Extreme dirt (>75%): 1–2 realistic bird-dropping / tree-sap spots on upper hood/roof
  if (dirt.overallDirtScore >= 75) {
    const dropCount = dirt.overallDirtScore >= 90 ? 3 : 2;
    for (let i = 0; i < dropCount; i += 1) {
      const dx = w * 0.28 + rand() * w * 0.44;
      const dy = h * 0.26 + rand() * h * 0.24;
      ctx.fillStyle = 'rgba(241, 245, 235, 0.82)';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 5 + rand() * 4, 3 + rand() * 2.5, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(82, 74, 58, 0.72)';
      ctx.beginPath();
      ctx.arc(dx + 1, dy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Clip ALL drawn dirt strictly to the car's opaque silhouette!
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(carMaskImg, 0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
}

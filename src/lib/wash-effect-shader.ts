import { WASH_STAGES, type WashStageId } from '@/lib/wash-sequence';

const at = (id: WashStageId, edge: 'startMs' | 'endMs'): string => {
  const stage = WASH_STAGES.find((item) => item.id === id);
  return ((stage?.[edge] ?? 0) / 1000).toFixed(3);
};

/** Shared by both programs: the timeline and the path the spray gun follows */
const COMMON = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec4 uBox; // car outline in pixels: left, top, right, bottom

const float PRE_END = ${at('prerinse', 'endMs')};
const float FOAM_START = ${at('foam', 'startMs')};
const float FOAM_END = ${at('foam', 'endMs')};
const float RINSE_START = ${at('rinse', 'startMs')};
const float RINSE_END = ${at('rinse', 'endMs')};
const float WASH_END = ${at('finish', 'endMs')};

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// The gun sweeps left to right, then back one row lower
vec2 sweepPoint(float t, float duration, float rows) {
  float q = clamp(t / duration, 0.0, 0.9999) * rows;
  float row = floor(q);
  float along = fract(q);
  if (mod(row, 2.0) > 0.5) along = 1.0 - along;
  vec2 size = uBox.zw - uBox.xy;
  return vec2(
    mix(uBox.x - size.x * 0.05, uBox.z + size.x * 0.05, along),
    mix(uBox.y, uBox.w, (row + 0.5) / rows) + sin(t * 9.0) * size.y * 0.035
  );
}

// 0 = off, 1 = clear water, 2 = foam. xy = where the spray hits the car
vec3 gunState(float t) {
  if (t < PRE_END) return vec3(sweepPoint(t, PRE_END, 2.0), 1.0);
  if (t < FOAM_END) return vec3(sweepPoint(t - FOAM_START, FOAM_END - FOAM_START, 3.0), 2.0);
  if (t >= RINSE_START && t < RINSE_END)
    return vec3(sweepPoint(t - RINSE_START, RINSE_END - RINSE_START, 3.0), 1.0);
  return vec3(0.0);
}
`;

export const FULLSCREEN_VERTEX = /* glsl */ `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

export const WASH_FRAGMENT = /* glsl */ `${COMMON}
uniform sampler2D uCar;   // the car as it is on screen, transparent around it
uniform float uDirt;      // 0..1, colors the first water that runs off
uniform float uLightRoom; // 1 on the bright home studio, 0 in the dark bay
out vec4 outColor;

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1, 0)), f.x),
    mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += amp * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
    amp *= 0.5;
  }
  return sum;
}
// Distance to the nearest cell center, plus that cell's random number
vec2 cells(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 best = vec2(9.0, 0.0);
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y);
      float r = hash(i + g);
      vec2 d = g + 0.5 + 0.38 * vec2(sin(r * 40.0), cos(r * 71.0)) - f;
      float len = dot(d, d);
      if (len < best.x) best = vec2(len, r);
    }
  return vec2(sqrt(best.x), best.y);
}

// When the gun reaches this pixel, in seconds from the start of the stage
float arrival(vec2 p, float duration, float rows, float wobble) {
  vec2 size = uBox.zw - uBox.xy;
  float down = clamp((p.y - uBox.y) / size.y + wobble, 0.0, 0.999) * rows;
  float row = floor(down);
  float along = clamp((p.x - uBox.x + size.x * 0.05) / (size.x * 1.1), 0.0, 1.0);
  if (mod(row, 2.0) > 0.5) along = 1.0 - along;
  return (row + along) / rows * duration;
}

float carAlpha(vec2 p, float lod) {
  vec2 uv = p / uRes;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 0.0;
  return textureLod(uCar, uv, lod).a;
}

vec4 acc = vec4(0.0);
void over(vec3 color, float alpha) {
  alpha = clamp(alpha, 0.0, 1.0);
  acc = vec4(color * alpha, alpha) + acc * (1.0 - alpha);
}

float foamHeight(vec2 p, float unit, float slide) {
  vec2 q = vec2(p.x, p.y - slide) / unit;
  // Soft overlapping puffs, large to small
  float big = 1.0 - smoothstep(0.0, 0.95, cells(q * 13.0 + fbm(q * 6.0) * 1.6).x);
  float small_ = 1.0 - smoothstep(0.0, 0.95, cells(q * 34.0 + 11.0).x);
  return fbm(q * 7.0) * 0.75 + big * 0.24 + small_ * 0.1;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float t = uTime;
  vec2 size = uBox.zw - uBox.xy;
  float unit = size.x;             // every size below is relative to the car width
  vec2 q = (p - uBox.xy) / unit;
  float body = smoothstep(0.75, 0.97, carAlpha(p, 0.0));
  vec3 car = textureLod(uCar, p / uRes, 3.0).rgb;
  float light = dot(car, vec3(0.3, 0.59, 0.11));
  float grain = noise(q * 14.0);

  // --- floor: wet patch and the foam that dripped down
  vec2 ground = (p - vec2((uBox.x + uBox.z) * 0.5, uBox.w - size.y * 0.02)) / vec2(unit * 0.62, unit * 0.075);
  float ring = length(ground) + (fbm(q * vec2(7.0, 22.0)) - 0.5) * 0.7;
  float wet = smoothstep(0.4, 1.6, t) * (1.0 - smoothstep(WASH_END - 1.2, WASH_END - 0.1, t));
  float pool = (1.0 - smoothstep(0.55, 1.05, ring)) * wet * (1.0 - body);
  over(mix(vec3(0.32, 0.42, 0.5), vec3(0.55, 0.64, 0.72), uLightRoom), pool * 0.34);
  float ripple = smoothstep(0.62, 0.8, noise(q * vec2(16.0, 60.0) + vec2(t * 1.4, 0.0)));
  over(vec3(0.95, 0.98, 1.0), pool * ripple * 0.3);
  float suds = smoothstep(FOAM_START + 0.9, RINSE_START, t) * (1.0 - smoothstep(RINSE_END - 0.9, RINSE_END + 0.5, t));
  float clump = smoothstep(0.5, 0.62, fbm(q * vec2(15.0, 48.0) + 3.0));
  over(vec3(0.9, 0.94, 0.97), (1.0 - smoothstep(0.35, 0.95, ring)) * suds * clump * (1.0 - body) * 0.92);

  // --- first rinse: a water film, with the loosened dirt running down
  float preArrive = arrival(p, PRE_END, 2.0, (grain - 0.5) * 0.14);
  float soaked = smoothstep(0.0, 0.15, t - preArrive) * (1.0 - smoothstep(FOAM_END, RINSE_START, t));
  float meander = fbm(q * vec2(10.0, 6.0)) * 4.0;
  float flow = noise(vec2(q.x * 105.0 + meander, q.y * 11.0 - t * 5.5)) * noise(vec2(q.x * 42.0 + 9.0 + meander, q.y * 6.0 - t * 3.2));
  float stream = smoothstep(0.32, 0.6, flow);
  over(vec3(0.05, 0.07, 0.09), body * soaked * 0.16);
  vec3 runoff = mix(vec3(0.86, 0.93, 0.98), vec3(0.42, 0.31, 0.2), uDirt * 0.85);
  over(runoff, body * soaked * stream * 0.42);

  // --- snow foam: builds up where the gun has passed, slides down, is cut away by the rinse
  float rinseTime = t - RINSE_START;
  float rinseDuration = RINSE_END - RINSE_START;
  float foamed = t - FOAM_START;
  if (foamed > 0.0 && t < RINSE_END + 0.6) {
    float slide = unit * (0.012 * foamed + 0.007 * foamed * foamed) * (0.75 + noise(vec2(q.x * 5.0, 2.0)) * 0.5);
    float built = smoothstep(0.0, 0.42, foamed - arrival(p, FOAM_END - FOAM_START, 3.0, (grain - 0.5) * 0.16 + (noise(q * 55.0) - 0.5) * 0.06));
    float cut = arrival(p, rinseDuration, 3.0, (noise(q * 20.0 + 5.0) - 0.5) * 0.1 + (noise(q * 70.0) - 0.5) * 0.05);
    float left = 1.0 - smoothstep(-0.03, 0.1, rinseTime - cut);
    // Thicker than the car body on top, hanging in drops below it
    float hang = unit * 0.035 * noise(vec2(q.x * 30.0, 4.0)) * smoothstep(0.3, 2.4, foamed);
    float around = max(carAlpha(p, 3.2), max(carAlpha(p - vec2(0.0, hang), 1.5), carAlpha(p + vec2(0.0, unit * 0.008), 2.0)));
    float h = foamHeight(p, unit, slide);
    float amount = built * left * smoothstep(0.22, 0.62, around + (h - 0.6) * 0.5);
    float e = unit * 0.0035;
    float hx = foamHeight(p + vec2(e, 0.0), unit, slide) - h;
    float hy = foamHeight(p + vec2(0.0, e), unit, slide) - h;
    vec3 n = normalize(vec3(-hx, -hy, 0.055));
    float diffuse = clamp(dot(n, normalize(vec3(-0.35, -0.75, 0.6))), 0.0, 1.0);
    // The body shape stays readable: shade by the car below and toward the sills
    float shape = mix(0.9, 1.03, smoothstep(0.02, 0.5, light)) * mix(1.03, 0.9, clamp((p.y - uBox.y) / size.y, 0.0, 1.0));
    vec3 foam = mix(vec3(0.7, 0.76, 0.82), vec3(1.0), clamp(diffuse * 0.7 + h * 0.5, 0.0, 1.0)) * shape;
    foam += (noise((vec2(p.x, p.y - slide) / unit) * 210.0) - 0.5) * 0.05;
    float thickness = smoothstep(0.0, 0.55, amount * (0.72 + h * 0.6));
    over(foam, thickness * 0.985);
    // Glossy wet edge just behind the cut line
    float edge = smoothstep(0.0, 0.05, rinseTime - cut) * (1.0 - smoothstep(0.05, 0.5, rinseTime - cut));
    float strands = smoothstep(0.45, 0.8, noise(vec2(q.x * 85.0 + fbm(q * 9.0) * 5.0, q.y * 13.0 - t * 9.0)));
    over(vec3(0.93, 0.97, 1.0), body * edge * strands * 0.5);
  }

  // --- clean water sheet, then beads that drain and dry
  float clean = arrival(p, rinseDuration, 3.0, (grain - 0.5) * 0.12);
  float rinsed = smoothstep(0.05, 0.25, rinseTime - clean);
  float drying = 1.0 - smoothstep(RINSE_END + 0.1, WASH_END - 0.25, t + grain * 0.35);
  float bend = fbm(q * vec2(9.0, 5.0)) * 5.0;
  float sheet = smoothstep(0.38, 0.8, noise(vec2(q.x * 110.0 + bend, q.y * 9.0 - t * 5.0)) * (0.55 + noise(vec2(q.x * 26.0 + bend, q.y * 5.0 - t * 2.4))));
  float sheetFade = 1.0 - smoothstep(0.3, 1.5, rinseTime - clean);
  over(vec3(0.9, 0.96, 1.0), body * rinsed * sheet * sheetFade * 0.3);
  vec2 bead = cells(vec2(q.x, q.y - max(0.0, rinseTime - clean) * 0.004) * 120.0);
  float radius = 0.16 + 0.2 * fract(bead.y * 7.7);
  float drop = (1.0 - smoothstep(radius * 0.75, radius, bead.x)) * step(0.45, bead.y);
  float shine = 1.0 - smoothstep(0.0, radius * 0.55, bead.x);
  over(vec3(0.08, 0.12, 0.16), body * rinsed * drying * drop * 0.2);
  over(vec3(1.0), body * rinsed * drying * drop * shine * 0.75);

  // --- polished reflection gliding over the paint
  float glide = (t - RINSE_END - 0.25) / (WASH_END - RINSE_END - 0.35);
  float band = abs((p.x - uBox.x) / unit + (p.y - uBox.y) / unit * 0.55 - mix(-0.25, 1.5, glide));
  float gloss = exp(-band * band * 160.0) + 0.45 * exp(-pow(band - 0.13, 2.0) * 1500.0);
  over(vec3(1.0), body * gloss * smoothstep(0.0, 0.1, glide) * (1.0 - smoothstep(0.85, 1.0, glide)) * (0.18 + light * 0.5));

  // --- the gun: lance, fan of water, splash and mist
  vec3 gun = gunState(t);
  if (gun.z > 0.5) {
    bool isFoam = gun.z > 1.5;
    vec2 hit = gun.xy;
    float side = mix(-1.0, 1.0, smoothstep(uBox.x + unit * 0.25, uBox.z - unit * 0.25, hit.x));
    vec2 nozzle = hit + vec2(side * unit * 0.13, unit * 0.2);
    vec2 axis = hit - nozzle;
    float reach = length(axis);
    vec2 dir = axis / reach;
    vec2 rel = p - nozzle;
    float along = dot(rel, dir) / reach;
    float across = dot(rel, vec2(-dir.y, dir.x));
    float spread = unit * mix(0.004, isFoam ? 0.075 : 0.055, clamp(along, 0.0, 1.0));
    float lane = across / spread;
    float speed = isFoam ? 7.0 : 16.0;
    float threads = noise(vec2(lane * (isFoam ? 5.0 : 11.0), along * 5.0 - t * speed)) * 0.65
      + noise(vec2(lane * 23.0, along * 11.0 - t * speed * 1.6)) * 0.35;
    float jet = (1.0 - smoothstep(0.7, 1.05, abs(lane))) * smoothstep(0.0, 0.02, along) * (1.0 - smoothstep(0.92, 1.08, along));
    vec3 water = mix(vec3(0.88, 0.94, 0.99), vec3(0.86, 0.91, 0.94), uLightRoom);
    vec3 spray = isFoam ? vec3(0.96, 0.98, 1.0) * mix(1.0, 0.88, uLightRoom) : water;

    float far = length((p - hit) / vec2(1.0, 0.85)) / unit;
    float cloud = fbm((p - hit) / unit * 13.0 - normalize(p - hit + 0.01) * t * 2.4);
    over(spray, (1.0 - smoothstep(0.0, isFoam ? 0.13 : 0.17, far)) * smoothstep(0.3, 0.72, cloud) * 0.62);
    float mist = (1.0 - smoothstep(0.05, 0.34, far)) * fbm(q * 5.0 + vec2(t * 0.5, -t * 0.35));
    over(spray, mist * mix(0.3, 0.42, uLightRoom));
    over(spray, jet * smoothstep(0.22, 0.75, threads) * mix(0.95, 0.6, along));

    vec2 handle = normalize(vec2(side * 0.42, 1.0));
    vec2 onLance = p - nozzle;
    float s = dot(onLance, handle);
    float off = dot(onLance, vec2(-handle.y, handle.x));
    float tip = unit * 0.028;
    float half_ = unit * (s < tip ? 0.0085 : 0.0058);
    float lance = step(0.0, s) * (1.0 - smoothstep(half_ - 1.0, half_ + 0.5, abs(off)));
    float round_ = sqrt(max(0.0, 1.0 - pow(off / half_, 2.0)));
    vec3 steel = s < tip ? vec3(1.0, 0.36, 0.12) * (0.45 + 0.6 * round_) : mix(vec3(0.12), vec3(0.72, 0.75, 0.78), pow(round_, 3.0));
    over(steel, lance);
  }

  float fade = 1.0 - smoothstep(WASH_END - 0.2, WASH_END, t);
  outColor = acc * fade;
}`;

export const DROPLET_COUNT = 420;

/** Droplets bounce off the spot the spray is hitting and fall. No state: all from the clock */
export const DROPLET_VERTEX = /* glsl */ `${COMMON}
in float index;
out float vAlpha;
out float vFoam;
out vec2 vDir;
void main() {
  float r1 = hash(vec2(index, 1.7)), r2 = hash(vec2(index, 9.1)), r3 = hash(vec2(index, 5.3));
  float life = 0.45 + 0.5 * r1;
  float phase = r2 * life;
  float cycle = floor((uTime + phase) / life);
  float born = cycle * life - phase;
  float age = uTime - born;
  vec3 gun = gunState(max(born, 0.0));
  float unit = uBox.z - uBox.x;
  float angle = hash(vec2(index, cycle)) * 6.2832;
  float force = unit * (0.12 + 0.38 * r3) * (gun.z > 1.5 ? 0.5 : 1.0);
  vec2 velocity = vec2(cos(angle), sin(angle) * 0.7 - 0.55) * force;
  float gravity = unit * 0.95;
  vec2 pos = gun.xy + velocity * age + vec2(0.0, 0.5 * gravity * age * age);
  vDir = normalize(velocity + vec2(0.0, gravity * age) + 0.001);
  vFoam = step(1.5, gun.z);
  bool alive = born > 0.0 && gun.z > 0.5 && pos.y < uBox.w + unit * 0.05;
  vAlpha = alive ? (1.0 - age / life) : 0.0;
  gl_PointSize = alive ? max(2.0, unit * (0.006 + 0.012 * r1 * r1)) : 0.0;
  gl_Position = vec4(pos.x / uRes.x * 2.0 - 1.0, 1.0 - pos.y / uRes.y * 2.0, 0.0, 1.0);
}`;

export const DROPLET_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform float uLightRoom;
in float vAlpha;
in float vFoam;
in vec2 vDir;
out vec4 outColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  // Stretched along the direction of travel, like a short exposure
  float along = dot(c, vDir), across = dot(c, vec2(-vDir.y, vDir.x));
  float shape = 1.0 - smoothstep(0.3, 0.5, length(vec2(along, across * mix(3.2, 1.3, vFoam))));
  vec3 water = mix(vec3(0.9, 0.96, 1.0), vec3(0.68, 0.76, 0.82), uLightRoom * (1.0 - vFoam));
  float alpha = shape * vAlpha * 0.9;
  outColor = vec4(water * alpha, alpha);
}`;

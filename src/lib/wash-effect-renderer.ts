import {
  DROPLET_COUNT,
  DROPLET_FRAGMENT,
  DROPLET_VERTEX,
  FULLSCREEN_VERTEX,
  WASH_FRAGMENT,
} from '@/lib/wash-effect-shader';

/** Draws the car exactly where it is on screen. Returns false while it is not ready */
export type DrawCarOnScreen = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
) => boolean;

export interface PixelBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Outline of everything that is at least half opaque, or null when nothing is */
export function findOpaqueBox(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): PixelBox | null {
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if ((rgba[(y * width + x) * 4 + 3] ?? 0) < 128) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return right < 0 ? null : { left, top, right: right + 1, bottom: bottom + 1 };
}

function createProgram(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
): WebGLProgram {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Shader could not be created');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader error');
    }
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  return program;
}

export interface WashEffectRenderer {
  resize: (width: number, height: number) => void;
  /** Reads the car again; call it while the camera may still be moving */
  updateCar: (draw: DrawCarOnScreen) => void;
  render: (seconds: number) => void;
  dispose: () => void;
}

/** Throws when the browser has no WebGL2 */
export function createWashEffectRenderer(
  canvas: HTMLCanvasElement,
  options: { dirtiness: number; isLightRoom: boolean },
): WashEffectRenderer {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });
  const carCanvas = document.createElement('canvas');
  const carCtx = carCanvas.getContext('2d', { willReadFrequently: true });
  if (!gl || !carCtx) throw new Error('WebGL2 is not available');

  const wash = createProgram(gl, FULLSCREEN_VERTEX, WASH_FRAGMENT);
  const droplets = createProgram(gl, DROPLET_VERTEX, DROPLET_FRAGMENT);
  const addVertices = (program: WebGLProgram, name: string, data: Float32Array, size: number) => {
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    return vao;
  };
  const screenVertices = addVertices(wash, 'corner', new Float32Array([-1, -1, 3, -1, -1, 3]), 2);
  const dropletVertices = addVertices(
    droplets,
    'index',
    Float32Array.from({ length: DROPLET_COUNT }, (_, i) => i + 1),
    1,
  );
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /** Fractions of the canvas size */
  let box: PixelBox | null = null;

  const setCommonUniforms = (program: WebGLProgram, seconds: number, area: PixelBox) => {
    gl.useProgram(program);
    const { width, height } = canvas;
    gl.uniform2f(gl.getUniformLocation(program, 'uRes'), width, height);
    gl.uniform1f(gl.getUniformLocation(program, 'uTime'), seconds);
    gl.uniform1f(
      gl.getUniformLocation(program, 'uLightRoom'),
      options.isLightRoom ? 1 : 0,
    );
    gl.uniform4f(
      gl.getUniformLocation(program, 'uBox'),
      area.left * width,
      area.top * height,
      area.right * width,
      area.bottom * height,
    );
  };

  return {
    resize: (width, height) => {
      canvas.width = Math.max(1, Math.round(width));
      canvas.height = Math.max(1, Math.round(height));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    updateCar: (draw) => {
      const scale = Math.min(1, 900 / Math.max(1, canvas.clientWidth));
      const width = Math.max(1, Math.round(canvas.clientWidth * scale));
      const height = Math.max(1, Math.round(canvas.clientHeight * scale));
      carCanvas.width = width;
      carCanvas.height = height;
      if (!draw(carCtx, width, height)) return;
      const pixels = carCtx.getImageData(0, 0, width, height).data;
      const found = findOpaqueBox(pixels, width, height);
      if (!found) return;
      box = {
        left: found.left / width,
        right: found.right / width,
        top: found.top / height,
        bottom: found.bottom / height,
      };
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, carCanvas);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    render: (seconds) => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!box) return;
      setCommonUniforms(wash, seconds, box);
      gl.uniform1f(gl.getUniformLocation(wash, 'uDirt'), options.dirtiness);
      gl.bindVertexArray(screenVertices);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      setCommonUniforms(droplets, seconds, box);
      gl.bindVertexArray(dropletVertices);
      gl.drawArrays(gl.POINTS, 0, DROPLET_COUNT);
    },
    // The canvas is thrown away with its component, which also frees the GPU memory
    dispose: () => {
      gl.deleteTexture(texture);
      gl.deleteProgram(wash);
      gl.deleteProgram(droplets);
    },
  };
}

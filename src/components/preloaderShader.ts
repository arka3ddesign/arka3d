/**
 * WebGL2 / WebGL1 curved panoramic cylinder renderer for the ARKA 3D DESIGN preloader.
 * Renders a horizontal strip of architectural plates inside a concave lens-distorted mask
 * that decelerates onto the final hero image and wave-flattens smoothly to 100vw x 100vh.
 */

export interface LoadedImageAsset {
  url: string;
  image: HTMLImageElement;
  aspect: number;
}

export interface ShaderFrameState {
  scrollIndex: number;
  aperture: number;
  bendStrength: number;
  curveFactor: number;
  expandX: number;
  expandY: number;
  waveAmp: number;
  wavePhase: number;
  sideSpread: number;
  heroWidthBoost: number;
  bgColor: readonly [number, number, number];
}

interface CardSlot {
  index: number;
  texture: WebGLTexture | null;
  aspect: number;
}

const VERTEX_SOURCE = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SOURCE = `
precision highp float;

varying vec2 v_uv;

uniform sampler2D u_tex;
uniform vec2 u_resolution;
uniform float u_screenAspect;
uniform float u_imgAspect;
uniform float u_cardX;
uniform float u_cardHalfW;
uniform float u_aperture;
uniform float u_bendStrength;
uniform float u_curveFactor;
uniform float u_expandX;
uniform float u_expandY;
uniform float u_waveAmp;
uniform float u_wavePhase;

void main() {
  vec2 nxNy = v_uv * 2.0 - 1.0;
  float nx = nxNy.x;
  float ny = nxNy.y;

  // Responsive concave profile: pinched at center, flaring toward outer cylinder edges
  float isPortrait = clamp((1.15 - u_screenAspect) / 0.65, 0.0, 1.0);
  float baseCenterH = mix(0.245, 0.18, isPortrait);
  float baseEdgeH = mix(0.415, 0.305, isPortrait);

  float ax = clamp(abs(nx), 0.0, 1.0);
  float arch = mix(ax * ax, 1.0 - cos(ax * 1.38), 0.5);

  float curvedHalfH = mix(baseCenterH, baseCenterH + (baseEdgeH - baseCenterH) * arch, u_curveFactor) * u_aperture;
  float baseHalfH = mix(curvedHalfH, 1.02, u_expandY);

  // Subtle organic liquid/wave elasticity as top and bottom edges flatten
  float waveMask = 0.42 + 0.58 * cos(ax * 1.12);
  float waveTop = u_waveAmp * sin(nx * 4.1 - u_wavePhase) * waveMask;
  float waveBot = -u_waveAmp * sin(nx * 4.1 - u_wavePhase + 0.55) * waveMask;

  float topY = baseHalfH + waveTop;
  float botY = -baseHalfH + waveBot;

  // Pixel-accurate anti-aliased clipping mask
  float pxX = 2.4 / max(u_resolution.x, 1.0);
  float pxY = 2.4 / max(u_resolution.y, 1.0);

  float maskX = 1.0 - smoothstep(u_cardHalfW - pxX, u_cardHalfW + pxX, abs(nx - u_cardX));
  float maskY = smoothstep(-pxY, pxY, min(topY - ny, ny - botY));
  float alpha = maskX * maskY;

  if (alpha <= 0.001) {
    discard;
  }

  // Local card coordinates mapped along the concave cylinder surface
  float uCard = (nx - u_cardX) / max(u_cardHalfW * 2.0, 0.0001) + 0.5;
  float vCard = (ny - botY) / max(topY - botY, 0.0001);

  // Subtle cylindrical lens foreshortening + interior wave ripple that relaxes cleanly to 0
  float cylU = 0.5 + (uCard - 0.5) * (1.0 - 0.075 * u_bendStrength * (1.0 - ax * ax));
  float rippleV = u_waveAmp * 0.16 * sin(nx * 4.1 - u_wavePhase) * (1.0 - abs(vCard * 2.0 - 1.0));
  float cylV = clamp(vCard + rippleV, 0.0, 1.0);

  // Aspect-correct object-fit: cover centered inside the card / full viewport
  float refCenterH = mix(baseCenterH, 1.0, u_expandY);
  float boxAspect = (u_cardHalfW * u_screenAspect) / max(refCenterH, 0.05);
  vec2 texUV = vec2(cylU, cylV);

  if (u_imgAspect > boxAspect) {
    float scale = boxAspect / max(u_imgAspect, 0.001);
    texUV.x = 0.5 + (cylU - 0.5) * scale;
  } else {
    float scale = u_imgAspect / max(boxAspect, 0.001);
    texUV.y = 0.5 + (cylV - 0.5) * scale;
  }

  vec4 texColor = texture2D(u_tex, clamp(texUV, 0.001, 0.999));

  // Subtle 3D cylindrical depth shading that dissolves completely at full-bleed lock
  float edgeShade = 1.0 - 0.08 * u_bendStrength * (1.0 - ax);
  float rimShade = 1.0 - 0.05 * u_bendStrength * pow(abs(vCard * 2.0 - 1.0), 2.2);
  vec3 finalRgb = texColor.rgb * edgeShade * rimShade;

  gl_FragColor = vec4(finalRgb, alpha);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Preloader shader compilation failed:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Downscales large source JPEGs onto an offscreen canvas before GPU upload so
 * uploading 12 high-res architectural renders stays light on mobile VRAM and smooth at 60fps.
 */
function createSizedSourceCanvas(
  image: HTMLImageElement,
  maxEdge: number,
): HTMLCanvasElement | HTMLImageElement {
  const w = image.naturalWidth || image.width;
  const h = image.naturalHeight || image.height;
  if (!w || !h || (w <= maxEdge && h <= maxEdge)) {
    return image;
  }
  const scale = maxEdge / Math.max(w, h);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return image;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export class CurvedGalleryWebGLRenderer {
  private gl: WebGLRenderingContext | WebGL2RenderingContext;
  private program: WebGLProgram;
  private quadBuffer: WebGLBuffer;
  private slots: CardSlot[] = [];
  private uniforms: {
    tex: WebGLUniformLocation | null;
    resolution: WebGLUniformLocation | null;
    screenAspect: WebGLUniformLocation | null;
    imgAspect: WebGLUniformLocation | null;
    cardX: WebGLUniformLocation | null;
    cardHalfW: WebGLUniformLocation | null;
    aperture: WebGLUniformLocation | null;
    bendStrength: WebGLUniformLocation | null;
    curveFactor: WebGLUniformLocation | null;
    expandX: WebGLUniformLocation | null;
    expandY: WebGLUniformLocation | null;
    waveAmp: WebGLUniformLocation | null;
    wavePhase: WebGLUniformLocation | null;
  };
  private width = 1;
  private height = 1;

  constructor(canvas: HTMLCanvasElement) {
    const contextOptions: WebGLContextAttributes = {
      alpha: false,
      antialias: true,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    };

    const gl = (
      canvas.getContext('webgl2', contextOptions) ||
      canvas.getContext('webgl', contextOptions) ||
      canvas.getContext('experimental-webgl', contextOptions)
    ) as WebGLRenderingContext | WebGL2RenderingContext | null;

    if (!gl || !('createShader' in gl)) {
      throw new Error('WebGL unavailable');
    }

    this.gl = gl;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SOURCE);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SOURCE);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      throw new Error('Shader compilation failed');
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      throw new Error('WebGL program allocation failed');
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error(`Program link failed: ${info ?? 'unknown error'}`);
    }

    this.program = program;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    if (!buffer) {
      gl.deleteProgram(program);
      throw new Error('WebGL vertex buffer creation failed');
    }
    this.quadBuffer = buffer;

    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    this.uniforms = {
      tex: gl.getUniformLocation(program, 'u_tex'),
      resolution: gl.getUniformLocation(program, 'u_resolution'),
      screenAspect: gl.getUniformLocation(program, 'u_screenAspect'),
      imgAspect: gl.getUniformLocation(program, 'u_imgAspect'),
      cardX: gl.getUniformLocation(program, 'u_cardX'),
      cardHalfW: gl.getUniformLocation(program, 'u_cardHalfW'),
      aperture: gl.getUniformLocation(program, 'u_aperture'),
      bendStrength: gl.getUniformLocation(program, 'u_bendStrength'),
      curveFactor: gl.getUniformLocation(program, 'u_curveFactor'),
      expandX: gl.getUniformLocation(program, 'u_expandX'),
      expandY: gl.getUniformLocation(program, 'u_expandY'),
      waveAmp: gl.getUniformLocation(program, 'u_waveAmp'),
      wavePhase: gl.getUniformLocation(program, 'u_wavePhase'),
    };

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  public resize(cssWidth: number, cssHeight: number, dpr: number) {
    const clampedDpr = Math.min(Math.max(dpr, 1), 2);
    const w = Math.max(1, Math.round(cssWidth * clampedDpr));
    const h = Math.max(1, Math.round(cssHeight * clampedDpr));
    const canvas = this.gl.canvas as HTMLCanvasElement;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    this.width = w;
    this.height = h;
    this.gl.viewport(0, 0, w, h);
  }

  public setSlotCount(count: number) {
    for (const slot of this.slots) {
      if (slot.texture) this.gl.deleteTexture(slot.texture);
    }
    this.slots = Array.from({ length: count }, (_, index) => ({
      index,
      texture: null,
      aspect: 1.78,
    }));
  }

  public uploadAsset(index: number, asset: LoadedImageAsset, isHero: boolean) {
    const slot = this.slots[index];
    if (!slot) return;
    const gl = this.gl;
    if (slot.texture) {
      gl.deleteTexture(slot.texture);
    }

    const tex = gl.createTexture();
    if (!tex) return;

    const maxTexSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048;
    const targetMaxEdge = Math.min(maxTexSize, isHero ? 2048 : 1280);
    const source = createSizedSourceCanvas(asset.image, targetMaxEdge);

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

    slot.texture = tex;
    slot.aspect = asset.aspect;
  }

  public render(
    state: ShaderFrameState,
    heroSlotIndex: number,
    stripAssetIndices: readonly number[],
  ) {
    const gl = this.gl;
    const [r, g, b] = state.bgColor;
    gl.clearColor(r, g, b, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (state.aperture <= 0.001 || this.slots.length === 0 || stripAssetIndices.length === 0) {
      return;
    }

    const screenAspect = this.width / Math.max(this.height, 1);
    const isPortrait = screenAspect < 1.12;
    const baseHalfW = isPortrait ? 0.56 : 0.34;
    const gap = isPortrait ? 0.065 : 0.048;
    const pitch = baseHalfW * 2 + gap;

    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.uniform2f(this.uniforms.resolution, this.width, this.height);
    gl.uniform1f(this.uniforms.screenAspect, screenAspect);
    gl.uniform1f(this.uniforms.aperture, state.aperture);
    gl.uniform1f(this.uniforms.bendStrength, state.bendStrength);
    gl.uniform1f(this.uniforms.curveFactor, state.curveFactor);
    gl.uniform1f(this.uniforms.expandX, state.expandX);
    gl.uniform1f(this.uniforms.expandY, state.expandY);
    gl.uniform1f(this.uniforms.waveAmp, state.waveAmp);
    gl.uniform1f(this.uniforms.wavePhase, state.wavePhase);
    gl.uniform1i(this.uniforms.tex, 0);

    // Draw non-hero strip cards first, then hero card last so expansion never z-fights
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < stripAssetIndices.length; i++) {
        const isHeroCard = i === heroSlotIndex;
        if ((pass === 0 && isHeroCard) || (pass === 1 && !isHeroCard)) {
          continue;
        }

        const assetIndex = stripAssetIndices[i];
        const assetSlot = this.slots[assetIndex];
        if (!assetSlot?.texture) continue;

        let cardX = (i - state.scrollIndex) * pitch;
        if (!isHeroCard && state.sideSpread > 0) {
          const dir = i < heroSlotIndex ? -1 : 1;
          cardX += dir * state.sideSpread;
        }

        const lockedHeroHalfW = isPortrait ? 0.72 : 0.52;
        const cardHalfW = isHeroCard
          ? baseHalfW +
            (lockedHeroHalfW - baseHalfW) * state.heroWidthBoost +
            (1.03 - lockedHeroHalfW) * state.expandX
          : baseHalfW;

        if (cardX + cardHalfW < -1.08 || cardX - cardHalfW > 1.08) {
          continue;
        }

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, assetSlot.texture);
        gl.uniform1f(this.uniforms.imgAspect, assetSlot.aspect);
        gl.uniform1f(this.uniforms.cardX, cardX);
        gl.uniform1f(this.uniforms.cardHalfW, cardHalfW);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    }
  }

  public dispose() {
    const gl = this.gl;
    for (const slot of this.slots) {
      if (slot.texture) gl.deleteTexture(slot.texture);
    }
    this.slots = [];
    gl.deleteBuffer(this.quadBuffer);
    gl.deleteProgram(this.program);
  }
}

import * as THREE from "three";

/** Objects on this layer (rain, fireflies, sprites) are drawn but get no outlines. */
export const FX_LAYER = 1;


const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/*
 * The edge detection follows three.js's RenderPixelatedPass (MIT), itself
 * after t3ssel8r's pixel-art renders: depth edges darken a silhouette's
 * nearer pixel, normal edges brighten convex creases. On top of that:
 * filmic tone mapping, a cool-shadow / warm-light grade, a sky with stars
 * and a moon, the pixel effects layer, and a light ordered (Bayer) dither so
 * gradients stay smooth.
 */
const fragmentShader = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform sampler2D tDepth;
  uniform sampler2D tNormal;
  uniform vec4 resolution;
  uniform float normalEdge;
  uniform float depthEdge;
  uniform vec3 skyTop;
  uniform vec3 skyBottom;
  uniform float night;
  uniform float time;
  uniform float exposure;
  uniform float flash;
  uniform float levels;
  uniform sampler2D tFxColor;
  uniform sampler2D tFxLight;
  varying vec2 vUv;

  float getDepth(vec2 o) { return texture2D(tDepth, vUv + o * resolution.zw).r; }
  vec3 getNormal(vec2 o) { return texture2D(tNormal, vUv + o * resolution.zw).rgb * 2.0 - 1.0; }

  float depthEdgeIndicator(float depth) {
    float diff = 0.0;
    diff += clamp(getDepth(vec2(1.0, 0.0)) - depth, 0.0, 1.0);
    diff += clamp(getDepth(vec2(-1.0, 0.0)) - depth, 0.0, 1.0);
    diff += clamp(getDepth(vec2(0.0, 1.0)) - depth, 0.0, 1.0);
    diff += clamp(getDepth(vec2(0.0, -1.0)) - depth, 0.0, 1.0);
    return floor(smoothstep(0.004, 0.012, diff) * 2.0) / 2.0;
  }

  float neighborNormalEdge(vec2 o, float depth, vec3 normal) {
    float depthDiff = getDepth(o) - depth;
    vec3 n = getNormal(o);
    float normalDiff = dot(normal - n, vec3(1.0));
    float ni = clamp(smoothstep(-0.01, 0.01, normalDiff), 0.0, 1.0);
    float di = clamp(sign(depthDiff * 0.25 + 0.0025), 0.0, 1.0);
    return (1.0 - dot(normal, n)) * di * ni;
  }

  float normalEdgeIndicator(float depth, vec3 normal) {
    float s = 0.0;
    s += neighborNormalEdge(vec2(0.0, -1.0), depth, normal);
    s += neighborNormalEdge(vec2(0.0, 1.0), depth, normal);
    s += neighborNormalEdge(vec2(-1.0, 0.0), depth, normal);
    s += neighborNormalEdge(vec2(1.0, 0.0), depth, normal);
    return step(0.1, s);
  }

  float bayer(vec2 p) {
    int x = int(mod(p.x, 4.0));
    int y = int(mod(p.y, 4.0));
    float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
    return (m[x + y * 4] + 0.5) / 16.0;
  }

  vec3 aces(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  }

  vec3 toSRGB(vec3 c) {
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  }

  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  void main() {
    vec4 texel = texture2D(tDiffuse, vUv);
    float depth = getDepth(vec2(0.0));
    vec3 col;

    if (depth > 0.99999) {
      col = mix(skyBottom, skyTop, smoothstep(0.0, 1.0, vUv.y)) + texel.rgb;
      vec2 px = floor(gl_FragCoord.xy);
      float h = hash(px);
      if (h > 0.9965) {
        float tw = 0.55 + 0.45 * sin(time * (1.5 + h * 40.0) + h * 300.0);
        col += vec3(0.9, 0.92, 1.0) * night * tw * smoothstep(0.2, 0.7, vUv.y) * 1.5;
      }
      float r = max(3.0, resolution.y * 0.03);
      vec2 m = resolution.xy * vec2(0.86, 0.82);
      float d = length(gl_FragCoord.xy - m);
      float d2 = length(gl_FragCoord.xy - m - vec2(r * 0.55, r * 0.35));
      if (d < r && d2 > r * 0.9) col = mix(col, vec3(1.3, 1.22, 1.0), smoothstep(0.45, 0.85, night));
    } else {
      vec3 normal = getNormal(vec2(0.0));
      float dei = depthEdgeIndicator(depth);
      float nei = normalEdgeIndicator(depth, normal);
      float s = dei > 0.0 ? (1.0 - depthEdge * dei) : (1.0 + normalEdge * nei);
      col = texel.rgb * s;
    }

    col += flash * vec3(0.55, 0.6, 0.75);
    col = aces(col * exposure);

    float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(vec3(l), col, 1.15);
    col *= mix(vec3(0.92, 0.98, 1.08), vec3(1.05, 1.0, 0.92), smoothstep(0.04, 0.6, l));
    vec2 q = vUv - 0.5;
    col *= 1.0 - dot(q, q) * 0.4;
    col = toSRGB(clamp(col, 0.0, 1.0));

    // The pixel effects layer (pixelfx's two buffers): pixels over the scene, then light added on top.
    vec2 fuv = vec2(vUv.x, 1.0 - vUv.y);
    vec4 fc = texture2D(tFxColor, fuv);
    col = mix(col, fc.rgb, fc.a);
    col = min(col + texture2D(tFxLight, fuv).rgb, vec3(1.0));

    float b = bayer(gl_FragCoord.xy) - 0.5;
    col = floor(col * levels + 0.5 + b) / levels;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export type SkyUniforms = { top: THREE.Color; bottom: THREE.Color; night: number; exposure: number; flash: number };

/**
 * Renders the scene twice at the canvas's low resolution (colour + depth,
 * then view normals), then composites both into the canvas with one
 * full-screen shader. The canvas is scaled up with nearest-neighbour
 * sampling, so every pixel on screen is a real pixel of the render.
 */
export class PixelPipeline {
  private readonly beauty: THREE.WebGLRenderTarget;
  private readonly normals: THREE.WebGLRenderTarget;
  private readonly normalMaterial = new THREE.MeshNormalMaterial();
  private readonly material: THREE.ShaderMaterial;
  private readonly quad: THREE.Mesh;
  private readonly quadScene = new THREE.Scene();
  private readonly quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    const target = () =>
      new THREE.WebGLRenderTarget(1, 1, {
        type: THREE.HalfFloatType,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
      });
    this.beauty = target();
    this.beauty.depthTexture = new THREE.DepthTexture(1, 1);
    this.normals = target();

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDiffuse: { value: this.beauty.texture },
        tDepth: { value: this.beauty.depthTexture },
        tNormal: { value: this.normals.texture },
        resolution: { value: new THREE.Vector4(1, 1, 1, 1) },
        normalEdge: { value: 0.32 },
        depthEdge: { value: 0.42 },
        skyTop: { value: new THREE.Color() },
        skyBottom: { value: new THREE.Color() },
        night: { value: 0 },
        time: { value: 0 },
        exposure: { value: 1 },
        flash: { value: 0 },
        levels: { value: 40 },
        tFxColor: { value: null },
        tFxLight: { value: null },
      },
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  /** The pixel effects layer's two buffers, as textures at the render's size. */
  setFx(color: THREE.Texture, light: THREE.Texture) {
    this.material.uniforms.tFxColor.value = color;
    this.material.uniforms.tFxLight.value = light;
  }

  setSize(width: number, height: number) {
    this.beauty.setSize(width, height);
    this.normals.setSize(width, height);
    this.material.uniforms.resolution.value.set(width, height, 1 / width, 1 / height);
  }

  render(scene: THREE.Scene, camera: THREE.Camera, sky: SkyUniforms, time: number) {
    const r = this.renderer;
    const u = this.material.uniforms;
    u.skyTop.value.copy(sky.top);
    u.skyBottom.value.copy(sky.bottom);
    u.night.value = sky.night;
    u.exposure.value = sky.exposure;
    u.flash.value = sky.flash;
    u.time.value = time;

    r.shadowMap.needsUpdate = true;
    camera.layers.enableAll();
    r.setClearColor(0x000000, 0);
    r.setRenderTarget(this.beauty);
    r.render(scene, camera);

    camera.layers.set(0);
    scene.overrideMaterial = this.normalMaterial;
    r.setClearColor(0x8080ff, 1);
    r.setRenderTarget(this.normals);
    r.render(scene, camera);
    scene.overrideMaterial = null;
    camera.layers.enableAll();

    r.setRenderTarget(null);
    r.render(this.quadScene, this.quadCamera);
  }

  dispose() {
    this.beauty.depthTexture?.dispose();
    this.beauty.dispose();
    this.normals.dispose();
    this.normalMaterial.dispose();
    this.material.dispose();
    this.quad.geometry.dispose();
  }
}

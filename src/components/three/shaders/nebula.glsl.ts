// src/components/three/shaders/nebula.glsl.ts
export const nebulaVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const nebulaFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  // Simple hash + value-noise FBM
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1, 0)), u.x),
      mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x),
      u.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int k = 0; k < 5; k++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv * 3.0;
    float n1 = fbm(uv + vec2(uTime * 0.012, uTime * 0.008));
    float n2 = fbm(uv * 1.7 - vec2(uTime * 0.006, 0.0));
    float n = smoothstep(0.35, 0.95, n1 * 0.6 + n2 * 0.4);

    vec3 col = mix(uColorA, uColorB, n);

    // Edge fade (vignette so plane edges aren't hard)
    vec2 c = vUv - 0.5;
    float vig = smoothstep(0.6, 0.15, length(c));

    gl_FragColor = vec4(col * vig, n * 0.55 * vig);
  }
`;

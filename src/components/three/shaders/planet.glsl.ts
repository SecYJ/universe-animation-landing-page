export const planetVertex = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vPosW;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPosW = worldPos.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const planetFragment = /* glsl */ `
  precision highp float;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  varying vec2 vUv;

  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uAtmo;
  uniform vec3 uSunDir;
  uniform vec3 uCameraPos;
  uniform float uHoverIntensity;

  // FBM
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), u.x),
               mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int k = 0; k < 5; k++) { v += a * noise(p); p *= 2.07; a *= 0.5; }
    return v;
  }

  void main() {
    // Surface UV with slow rotation
    vec2 uv = vec2(vUv.x + uTime * 0.012, vUv.y);
    float bands = sin(uv.y * 8.0) * 0.06;
    float surf = fbm(uv * 4.0 + bands);
    vec3 base = mix(uColorA, uColorB, smoothstep(0.35, 0.85, surf));

    // Day/night terminator
    float lambert = max(0.0, dot(vNormalW, normalize(uSunDir)));
    float lit = smoothstep(0.0, 0.2, lambert);
    vec3 dayCol = base * (0.55 + 0.9 * lit);
    vec3 nightCol = base * 0.06;
    vec3 col = mix(nightCol, dayCol, lit);

    // Fresnel atmospheric rim
    vec3 V = normalize(uCameraPos - vPosW);
    float fres = pow(1.0 - max(0.0, dot(V, vNormalW)), 2.4);
    vec3 atmo = uAtmo * fres * (0.7 + uHoverIntensity * 0.9);

    col += atmo;

    gl_FragColor = vec4(col, 1.0);
  }
`;

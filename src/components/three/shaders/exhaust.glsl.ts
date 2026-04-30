export const exhaustVertex = /* glsl */ `
  attribute float aOffset;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aHue;
  uniform float uTime;

  varying float vAge;
  varying float vHue;

  void main() {
    float lifespan = 1.4;
    float t = mod(uTime * aSpeed + aOffset, lifespan);
    vAge = t / lifespan;
    vHue = aHue;

    // Spawn at origin, descend along -Y, with slight outward fan
    float fan = (aHue - 0.5) * 0.6;
    vec3 p = vec3(fan * vAge * 1.2, -vAge * 4.0, fan * 0.4);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float size = aSize * (1.0 - vAge * 0.6) * 80.0;
    gl_PointSize = max(2.0, size / max(0.001, -mv.z));
  }
`;

export const exhaustFragment = /* glsl */ `
  precision highp float;
  varying float vAge;
  varying float vHue;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float core = smoothstep(0.5, 0.0, d);
    vec3 hot = mix(vec3(1.0, 0.95, 0.65), vec3(1.0, 0.45, 0.85), vHue);
    vec3 cool = mix(vec3(0.2, 0.7, 1.0), vec3(0.6, 0.2, 1.0), vHue);
    vec3 col = mix(hot, cool, vAge);
    float a = core * (1.0 - vAge);
    if (a < 0.02) discard;
    gl_FragColor = vec4(col, a);
  }
`;

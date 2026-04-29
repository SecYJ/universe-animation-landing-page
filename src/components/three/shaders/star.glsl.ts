export const starVertex = /* glsl */ `
  attribute float aSize;
  attribute float aTwinkle;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uWarp;
  uniform vec3 uCameraForward;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);

    // Stretch streak: project camera-forward into view space, stretch point along it
    float streak = uWarp * 6.0;
    vec3 forwardView = normalize(vec3(modelViewMatrix * vec4(uCameraForward, 0.0)));
    mv.xyz -= forwardView * streak * (0.5 + aSize);

    gl_Position = projectionMatrix * mv;

    float dist = -mv.z;
    float baseSize = aSize * (180.0 / max(dist, 0.001));
    gl_PointSize = baseSize * (1.0 + uWarp * 1.4);

    float tw = 0.6 + 0.4 * sin(uTime * (0.6 + aTwinkle * 1.4) + aTwinkle * 6.28);
    vAlpha = clamp(tw, 0.25, 1.0);
    vColor = aColor;
  }
`;

export const starFragment = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float core = smoothstep(0.5, 0.0, d);
    float halo = smoothstep(0.5, 0.15, d) * 0.35;
    float a = (core + halo) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor, a);
  }
`;

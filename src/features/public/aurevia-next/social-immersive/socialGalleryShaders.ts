export const panelVertex = `
attribute vec2 aUv;
uniform vec2 uCenter;
uniform vec2 uSize;
uniform vec2 uViewport;
uniform vec3 uShape;
varying vec2 vUv;
varying float vLight;
void main() {
  float x = aUv.x - .5;
  float y = .5 - aUv.y;
  float theta = x * uShape.x;
  float radius = uSize.x / uShape.x;
  float depth = radius * (1.0 - cos(theta));
  float yaw = uShape.y;
  float px = radius * sin(theta);
  float z = depth * cos(yaw) + px * sin(yaw);
  float screenX = px * cos(yaw) - depth * sin(yaw);
  float focal = uViewport.y * 1.7;
  float perspective = focal / (focal + z);
  vec2 offset = vec2(screenX, y * uSize.y + x * uShape.z) * perspective;
  vec2 screen = uCenter + vec2(offset.x, -offset.y);
  vec2 clip = vec2(screen.x * 2.0 / uViewport.x - 1.0, 1.0 - screen.y * 2.0 / uViewport.y);
  gl_Position = vec4(clip / perspective, 0.0, 1.0 / perspective);
  vUv = aUv;
  vLight = .94 + cos(theta + yaw) * .06;
}
`;

export const panelFragment = `
precision mediump float;
uniform sampler2D uPhoto;
uniform vec2 uCrop;
uniform vec2 uFocus;
uniform float uBrightness;
uniform float uDistortion;
varying vec2 vUv;
varying float vLight;
void main() {
  vec2 origin = vec2(.63, .54);
  float wave = exp(-9.0 * dot(vUv - origin, vUv - origin));
  vec2 shift = vec2(sin(vUv.y * 30.0) * .013, cos(vUv.x * 22.0) * .006) * wave * uDistortion;
  vec2 uv = clamp(vUv + shift, 0.0, 1.0) * uCrop + (1.0 - uCrop) * uFocus;
  vec3 color = texture2D(uPhoto, uv).rgb;
  float luminance = dot(color, vec3(.299, .587, .114));
  float weave = sin(gl_FragCoord.x * 1.8) * sin(gl_FragCoord.y * 1.8);
  color = mix(color, vec3(luminance), uDistortion * wave * .42);
  gl_FragColor = vec4(color * vLight * uBrightness * (1.0 - (.09 + weave * .08) * wave * uDistortion), 1.0);
}
`;

export function createPanelMesh(columns = 32) {
  const uv = new Float32Array((columns + 1) * 4);
  for (let i = 0; i <= columns; i++) {
    uv.set([i / columns, 0, i / columns, 1], i * 4);
  }
  return uv;
}

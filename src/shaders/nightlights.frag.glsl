// Night lights fragment shader
// Blends day texture with night lights based on sun angle per fragment

uniform sampler2D uDayTexture;
uniform sampler2D uNightTexture;
uniform sampler2D uSpecularMap;
uniform sampler2D uNormalMap;
uniform vec3 uSunDirection;  // Normalized direction to sun in world space

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vPosition;

void main() {
  // Compute per-fragment sun angle
  vec3 normal = normalize(vNormal);
  float sunDot = dot(normal, normalize(uSunDirection));

  // Day/night blend factor with soft terminator
  float dayFactor = smoothstep(-0.15, 0.15, sunDot);

  vec4 dayColor = texture2D(uDayTexture, vUv);
  vec4 nightColor = texture2D(uNightTexture, vUv);

  // Night lights are only visible on dark side, boosted for visibility
  vec4 nightLights = nightColor * (1.0 - dayFactor) * 2.5;

  // Simple specular highlight (ocean reflection)
  vec4 specular = texture2D(uSpecularMap, vUv);
  vec3 viewDir = normalize(cameraPosition - vPosition);
  vec3 halfVec = normalize(normalize(uSunDirection) + viewDir);
  float spec = pow(max(dot(normal, halfVec), 0.0), 64.0) * specular.r;

  vec4 finalDay = dayColor + vec4(spec * 0.8 * dayFactor);

  gl_FragColor = mix(nightLights, finalDay, dayFactor);
}

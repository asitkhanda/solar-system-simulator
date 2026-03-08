// Atmosphere vertex shader
// Passes view ray and sun direction to fragment shader for optical depth integration

uniform vec3 uSunDirection;   // Normalized direction to sun in world space
uniform float uAtmosphereRadius; // Outer atmosphere radius (scene units)
uniform float uPlanetRadius;     // Planet surface radius (scene units)

varying vec3 vRayOrigin;
varying vec3 vRayDir;
varying vec3 vSunDir;
varying vec3 vNormal;

void main() {
  vNormal = normalize(normalMatrix * normal);
  vSunDir = normalize(uSunDirection);

  // Ray from camera through this vertex
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vRayOrigin = cameraPosition;
  vRayDir = normalize(worldPos.xyz - cameraPosition);

  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}

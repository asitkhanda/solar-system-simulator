// Atmosphere fragment shader
// Approximates Rayleigh scattering + Mie scattering for atmospheric glow
// Based on Sean O'Neil's atmospheric scattering algorithm

uniform vec3 uSunDirection;
uniform float uAtmosphereRadius;
uniform float uPlanetRadius;
uniform vec3 uRayleighColor;  // Rayleigh scatter coefficients (per wavelength)
uniform float uMieStrength;
uniform float uDensityFalloff; // Controls atmosphere thickness

varying vec3 vRayOrigin;
varying vec3 vRayDir;
varying vec3 vSunDir;
varying vec3 vNormal;

const int NUM_SCATTER_POINTS = 10;
const int NUM_OPTICAL_DEPTH_POINTS = 10;
const float PI = 3.14159265359;

// Compute density of atmosphere at a point (exponential falloff from surface)
float atmosphereDensity(vec3 samplePoint) {
  float heightAboveSurface = length(samplePoint) - uPlanetRadius;
  float height01 = heightAboveSurface / (uAtmosphereRadius - uPlanetRadius);
  return exp(-height01 * uDensityFalloff) * (1.0 - height01);
}

// Integrate optical depth from pointA to pointB
float opticalDepth(vec3 rayOrigin, vec3 rayDir, float rayLength) {
  vec3 densityPoint = rayOrigin;
  float stepSize = rayLength / float(NUM_OPTICAL_DEPTH_POINTS - 1);
  float opticalDepth = 0.0;

  for (int i = 0; i < NUM_OPTICAL_DEPTH_POINTS; i++) {
    float density = atmosphereDensity(densityPoint);
    opticalDepth += density * stepSize;
    densityPoint += rayDir * stepSize;
  }
  return opticalDepth;
}

// Ray-sphere intersection. Returns (tMin, tMax) or (-1,-1) on miss.
vec2 raySphere(vec3 origin, vec3 dir, float radius) {
  float b = dot(dir, origin);
  float c = dot(origin, origin) - radius * radius;
  float disc = b * b - c;
  if (disc < 0.0) return vec2(-1.0, -1.0);
  float sqrtDisc = sqrt(disc);
  return vec2(-b - sqrtDisc, -b + sqrtDisc);
}

void main() {
  vec3 rayDir = normalize(vRayDir);

  // Find where ray intersects atmosphere
  vec2 atmosHit = raySphere(vRayOrigin, rayDir, uAtmosphereRadius);
  if (atmosHit.x < 0.0 && atmosHit.y < 0.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float rayStart = max(atmosHit.x, 0.0);
  float rayEnd = atmosHit.y;

  // Check if ray hits planet surface
  vec2 planetHit = raySphere(vRayOrigin, rayDir, uPlanetRadius);
  if (planetHit.x > 0.0) {
    rayEnd = min(rayEnd, planetHit.x);
  }

  float rayLength = rayEnd - rayStart;
  if (rayLength <= 0.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float stepSize = rayLength / float(NUM_SCATTER_POINTS - 1);
  vec3 scatterPoint = vRayOrigin + rayDir * rayStart;
  vec3 scatteredLight = vec3(0.0);

  // Rayleigh phase function
  float cosTheta = dot(rayDir, uSunDir);
  float rayleighPhase = (3.0 / (16.0 * PI)) * (1.0 + cosTheta * cosTheta);

  // Mie phase function (Henyey-Greenstein approximation)
  float g = 0.7; // asymmetry parameter
  float miePhase = (3.0 / (8.0 * PI)) *
    ((1.0 - g * g) * (1.0 + cosTheta * cosTheta)) /
    ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * cosTheta, 1.5));

  for (int i = 0; i < NUM_SCATTER_POINTS; i++) {
    // Sun ray optical depth (from scatter point toward sun)
    vec2 sunAtmosHit = raySphere(scatterPoint, uSunDir, uAtmosphereRadius);
    float sunRayLength = sunAtmosHit.y;
    float sunOD = opticalDepth(scatterPoint, uSunDir, sunRayLength);

    // View ray optical depth (from scatter point back to camera)
    float viewOD = opticalDepth(scatterPoint, -rayDir, stepSize * float(i));

    // Transmittance
    vec3 transmittance = exp(-(sunOD + viewOD) * uRayleighColor);

    float localDensity = atmosphereDensity(scatterPoint);
    scatteredLight += localDensity * transmittance * uRayleighColor * rayleighPhase * stepSize;
    scatteredLight += localDensity * transmittance * vec3(uMieStrength) * miePhase * stepSize;

    scatterPoint += rayDir * stepSize;
  }

  // Blend with surface based on view angle from normal
  float alpha = dot(-rayDir, vNormal);
  alpha = clamp(alpha * 2.0, 0.0, 1.0);
  alpha = 1.0 - alpha; // Edge = more atmosphere visible
  alpha *= clamp(rayLength / uAtmosphereRadius, 0.0, 1.0);

  gl_FragColor = vec4(scatteredLight * 15.0, alpha);
}

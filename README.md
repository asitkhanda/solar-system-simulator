# Solar System Simulation — Implementation Plan

## Context

Build a scientifically accurate, web-based 3D solar system simulation deployable at a URL. Users can navigate freely through space, view real-time planetary positions sourced from NASA's JPL Horizons API, and travel through time.

The project delivers in 5 phased milestones, each fully deployable.  
Phase 1 covers Earth + Moon as the foundation for all subsequent phases.

Goal: production-quality visualization (not a toy)
- High-fidelity NASA textures
- Custom GLSL shaders
- Accurate ephemeris data
- Spacecraft tracking

Desktop-first; mobile deferred.

---

## Final Tech Stack

| Layer              | Choice                                  |
|-------------------|------------------------------------------|
| Build tool        | Vite                                     |
| Frontend          | React 18                                 |
| 3D Rendering      | Three.js via React Three Fiber (R3F)     |
| R3F Helpers       | @react-three/drei                        |
| Post-processing   | @react-three/postprocessing              |
| State Management  | Zustand                                  |
| UI Styling        | Tailwind CSS                             |
| Backend/Proxy     | Vercel Serverless Functions              |
| Hosting           | Vercel                                   |
| Data Sources      | NASA JPL Horizons, SPICE, Open APIs      |

---

## Project Structure
hooks/
  useSimulation.ts
  useEphemeris.ts
  useCamera.ts
  useBodyFocus.ts

shaders/
  atmosphere.glsl
  clouds.glsl
  corona.glsl
  rings.glsl
  comet.glsl

store/
  simulationStore.ts
  cameraStore.ts
  uiStore.ts
  missionsStore.ts

lib/
  horizons.ts
  coordinates.ts
  spice.ts
  keplerian.ts
  constants.ts

data/
  bodies.ts
  missions.ts
  constellations.ts

assets/
  textures/
    earth/
    moon/
    starfield/

api/
  horizons.ts
  missions.ts


---

## Phase 1: Earth + Moon (Foundation)

### Goal
Deploy a live, navigable Earth-Moon system with real-time positions and time controls.

### Critical Files

1. **constants.ts**
   - 1 AU = 100 scene units
   - Scale via `log10(km)`
   - Radius exaggeration (50x in Explore mode)

2. **coordinates.ts**
   - ICRF → scene transform
   - Ecliptic conversion
   - Floating origin system

3. **horizons.ts**
   - Fetch planetary positions
   - Cache + batch queries

4. **keplerian.ts**
   - Offline fallback calculations

5. **simulationStore.ts**
   - simTime
   - speed
   - paused
   - scaleMode

6. **useEphemeris.ts**
   - Prefetch positions
   - Interpolation
   - Background updates

7. **Earth.tsx**
   - 8K albedo, clouds, night lights
   - Atmosphere shader
   - Axial tilt (23.44°)

8. **atmosphere.glsl**
   - Rayleigh scattering
   - Mie scattering
   - Sun-angle lighting

9. **Moon.tsx**
   - PBR mesh
   - Tidal lock rotation

10. **Starfield.tsx**
    - Cubemap background
    - Static stars

11. **SceneRoot.tsx**
    - R3F canvas setup
    - Lighting + postprocessing

12. **TimeControls.tsx**
    - Play/pause
    - Speed control
    - Date picker

13. **ScaleToggle.tsx**
    - Explore ↔ True scale

14. **useCamera.ts**
    - Free-fly
    - Target-lock
    - Overview

15. **api/horizons.ts**
    - Proxy for NASA API
    - CORS + caching

16. **vercel.json**
    - Routing config

---

## Phase 1 Assets

- Earth (Blue Marble 8K)
- Night lights (VIIRS)
- Clouds (MODIS)
- Moon textures (LROC)
- Starfield (Hipparcos catalog)

---

## Phase 2: Inner Planets + Sun

- Add Sun with emissive + corona
- Generic planet system
- Mercury, Venus, Mars
- Mars dust storms
- Venus cloud effects
- Batch Horizons queries
- Planet info panel

---

## Phase 3: Outer Planets + Minor Bodies

- Saturn rings shader
- Gas giant scattering
- Asteroid belt (~500K instances)
- Dwarf planets
- Comets with particle tails

---

## Phase 4: Spacecraft + Missions

- GLTF spacecraft models
- Trajectory lines
- Surface rover projections
- Mission timeline UI
- Crash markers

---

## Phase 5: Outer Limits

- Oort cloud (~10K particles)
- Kuiper belt
- Heliosphere boundary
- Interstellar objects

---

## HUD Features

| Feature                     | Phase |
|----------------------------|------|
| Time Controls              | 1    |
| Scale Toggle               | 1    |
| Planet Info Panel          | 2    |
| Distance Calculator        | 2    |
| Constellation Overlay      | 2    |
| Mission Timeline           | 4    |

---

## Coordinate System

1. Input: ICRF barycentric (km)
2. Convert to heliocentric
3. Apply ecliptic transform
4. km → AU
5. AU → scene units
6. Floating origin correction

---

## Camera Controls

### Keyboard
- E → Earth
- M → Moon
- S → Sun
- 1–8 → planets
- Space → play/pause
- [ / ] → speed
- T → scale toggle
- F → camera mode

### Mouse
- Left drag → rotate
- Scroll → zoom
- Right drag → pan
- Click → select body

---

## Verification (Phase 1)

- App runs locally
- Earth renders correctly
- Moon orbit accurate
- Time controls work
- Scale toggle works
- Camera works
- Deployment successful
- API returns valid data

---

## Key Libraries

```json
{
  "three": "^0.169",
  "@react-three/fiber": "^8.17",
  "@react-three/drei": "^9.114",
  "@react-three/postprocessing": "^2.16",
  "zustand": "^5",
  "react": "^18",
  "react-dom": "^18",
  "tailwindcss": "^3",
  "vite": "^5"
}

import type { VercelRequest, VercelResponse } from '@vercel/node';

const JPL_BASE = 'https://ssd.jpl.nasa.gov/api/horizons.api';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { target, start, stop, step } = req.query;

  if (!target || !start || !stop) {
    return res.status(400).json({ error: 'Missing required parameters: target, start, stop' });
  }

  // Build JPL Horizons API request
  // Using VECTORS table type for XYZ positions
  const params = new URLSearchParams({
    format: 'text',
    COMMAND: `'${target}'`,
    OBJ_DATA: 'YES',
    MAKE_EPHEM: 'YES',
    EPHEM_TYPE: 'VECTORS',
    CENTER: "'500@0'",        // Solar System Barycenter
    START_TIME: `'${start}'`,
    STOP_TIME: `'${stop}'`,
    STEP_SIZE: `'${step || '5m'}'`,
    VEC_TABLE: '2',           // XYZ + VX,VY,VZ
    VEC_CORR: 'NONE',
    OUT_UNITS: 'KM-S',        // km, km/s
    REF_PLANE: 'FRAME',       // ICRF
    REF_SYSTEM: 'ICRF',
    VECT_TABLE: '2',
    CSV_FORMAT: 'NO',
  });

  const jplUrl = `${JPL_BASE}?${params}`;

  try {
    const jplRes = await fetch(jplUrl, {
      headers: {
        'User-Agent': 'SolarSystemSim/1.0 (educational; contact via github)',
      },
    });

    if (!jplRes.ok) {
      const errText = await jplRes.text();
      console.error('[horizons proxy] JPL error:', jplRes.status, errText.slice(0, 200));
      return res.status(502).json({ error: 'JPL Horizons error', status: jplRes.status });
    }

    const text = await jplRes.text();

    // Cache for 5 minutes (positions don't change that fast)
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=60');
    res.setHeader('Content-Type', 'application/json');

    return res.status(200).json({ result: text });
  } catch (err) {
    console.error('[horizons proxy] Fetch error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

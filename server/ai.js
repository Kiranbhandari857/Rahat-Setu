import fs from 'fs';

// Only these hazard classes have a (planned) visual model. Earthquake / Landslide are review-context only.
const SIMULATED = {
  Flood: { label: 'flood_water_inundation', confidence: 0.91 },
  'Forest Fire': { label: 'active_fire_smoke_plume', confidence: 0.88 },
};

/**
 * Analyse an uploaded image.
 *  - If FASTAPI_URL is set and reachable -> real model result (source: 'model')
 *  - Otherwise -> clearly labelled SIMULATED result (source: 'simulated')
 */
export async function analyzeImage({ type, file }) {
  if (!SIMULATED[type]) {
    return { label: 'Visual review context only (class not evaluated)', confidence: null, source: 'none' };
  }
  if (!file) {
    return { label: 'No image uploaded', confidence: null, source: 'none' };
  }
  if (process.env.FASTAPI_URL) {
    try {
      const form = new FormData();
      form.append('file', new Blob([fs.readFileSync(file.path)]), file.originalname);
      form.append('hazard', type);
      const res = await fetch(`${process.env.FASTAPI_URL}/detect`, { method: 'POST', body: form });
      if (res.ok) {
        const d = await res.json();
        return { label: d.label, confidence: d.confidence, source: 'model' };
      }
    } catch (err) {
      console.warn('FastAPI detection service unreachable, using simulated analysis');
    }
  }
  return { ...SIMULATED[type], source: 'simulated' };
}

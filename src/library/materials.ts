import type { Material, MaterialProps } from '../types';

export const MATERIAL_LOOKUP: Record<Material, MaterialProps> = {
  cathode_NCM: { unitMass_g_m2: 200, frictionCoeff: 0.3, jerkLimit_mm_s3: 50000, defaultAccelLimit_mm_s2: 8000 },
  cathode_LFP: { unitMass_g_m2: 220, frictionCoeff: 0.3, jerkLimit_mm_s3: 50000, defaultAccelLimit_mm_s2: 8000 },
  anode:        { unitMass_g_m2: 150, frictionCoeff: 0.25, jerkLimit_mm_s3: 60000, defaultAccelLimit_mm_s2: 10000 },
  Cu_foil:      { unitMass_g_m2: 80,  frictionCoeff: 0.2, jerkLimit_mm_s3: 80000, defaultAccelLimit_mm_s2: 12000 },
  Al_foil:      { unitMass_g_m2: 40,  frictionCoeff: 0.2, jerkLimit_mm_s3: 100000, defaultAccelLimit_mm_s2: 15000 },
};

export function getMaterialProps(m: Material): MaterialProps {
  return MATERIAL_LOOKUP[m];
}

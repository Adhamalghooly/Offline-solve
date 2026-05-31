import { Slab, Beam, Column, SlabProps, MatProps } from '@/lib/structuralEngine';

export interface FEMInputModel {
  slabs: Slab[];
  beams: Beam[];
  columns: Column[];
  slabProps: SlabProps;
  mat: MatProps;
  meshDensity?: number;
  comparisonMode?: boolean;
}

export interface BeamLoadResult {
  beamId: string;
  oldMethodLoad: { deadLoad: number; liveLoad: number };
  femMethodLoad: { deadLoad: number; liveLoad: number; avgLoad: number; peakLoad: number };
  loads: { values: Array<{ position: number; w: number }> };
  differencePercent?: number;
}

export interface SlabMomentComparison {
  slabId: string;
  lx_m: number;
  fem: { Mx: number; My: number };
}

export interface RotationalCouplingResult {
  beamId: string;
  totalMoment_original_kNm: number;
  totalMoment_corrected_kNm: number;
  stable: boolean;
  kTheta_kNm_per_rad: number;
  maxDeltaTheta_rad: number;
}

export interface MergedResult {
  slabId: string;
  beamResults: Array<{
    beamId: string;
    elementShears_kN: number[];
    elementMoments_kNm: number[];
    maxShear_kN: number;
    maxMoment_kNm: number;
    endForcesLocal: { My1: number; My2: number; Vz1: number; Vz2: number };
  }>;
  equilibrium: {
    totalApplied_kN: number;
    totalReactions_kN: number;
    errorPct: number;
  };
  debug: {
    nTotalDOF: number;
    nSharedNodes: number;
  };
}

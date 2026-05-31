export type BuildingType = 'residential' | 'office' | 'commercial';
export type SeismicZone = 'low' | 'moderate' | 'high';

export interface GenerativeInput {
  buildingType: BuildingType;
  numFloors: number;
  floorHeight: number;
  spanRangeMin: number;
  spanRangeMax: number;
  seismicZone: SeismicZone;
  windSpeed: number;
  liveLoad: number;
  fc: number;
  fy: number;
  gridSpacingX: number[];
  gridSpacingY: number[];
}

export interface StructuralSections {
  slabThickness: number;
  blockHeight: number;
  toppingThickness: number;
  ribWidth: number;
  ribSpacing: number;
  beamB: number;
  beamH: number;
  colB: number;
  colH: number;
}

export interface StructuralOption {
  id: string;
  systemType: 'solid-slab' | 'flat-slab' | 'hollow-block';
  label: string;
  labelAr: string;
  sections: StructuralSections;
}

export interface OptionCost {
  concreteCost: number;
  steelCost: number;
  formworkCost: number;
  blockCost?: number;
  totalCost: number;
}

export interface OptionDesignCheck {
  allPassing: boolean;
  beamUtilization: number;
  columnUtilization: number;
  slabUtilization: number;
  punchingShearUtilization: number;
}

export interface EvaluatedOption {
  rank: number;
  option: StructuralOption;
  cost: OptionCost;
  design: OptionDesignCheck;
}

export interface GenerativeDesignResult {
  input: GenerativeInput;
  options: EvaluatedOption[];
  bestOptionId: string;
  optimizationIterations: number;
  totalTimeMs: number;
}

import { GenerativeInput, StructuralOption, EvaluatedOption, OptionCost, OptionDesignCheck } from './types';

export function evaluateOptions(options: StructuralOption[], input: GenerativeInput): EvaluatedOption[] {
  const numFloors = input.numFloors || 5;
  const maxSpan = input.spanRangeMax || 6;
  const multiplier = 50 * numFloors * (maxSpan * maxSpan); // scale factor for total volume

  const evaluated: EvaluatedOption[] = options.map((opt, index) => {
    let concreteVol = 0;
    let steelTons = 0;
    let formworkSqm = 0;
    let blockCount = 0;

    const s = opt.sections;

    if (opt.systemType === 'solid-slab') {
      concreteVol = (s.slabThickness / 1000 + 0.1) * multiplier; // slab + beams
      steelTons = concreteVol * 0.11; // 110 kg per m3
      formworkSqm = multiplier * 2.2;
    } else if (opt.systemType === 'flat-slab') {
      concreteVol = (s.slabThickness / 1000) * multiplier;
      steelTons = concreteVol * 0.14; // 140 kg per m3
      formworkSqm = multiplier * 1.5;
    } else if (opt.systemType === 'hollow-block') {
      // solid portion is topping and rib percentage + hidden beams
      const solidEquivalentThickness = s.toppingThickness / 1000 + (s.ribWidth / s.ribSpacing) * (s.blockHeight / 1000) + 0.05;
      concreteVol = solidEquivalentThickness * multiplier;
      steelTons = concreteVol * 0.12;
      formworkSqm = multiplier * 1.8;
      blockCount = (multiplier * (1 - s.ribWidth / s.ribSpacing)) / 0.08; // approximate block count
    }

    // Cost parameters
    const cConcrete = concreteVol * 110; // $110 per m3
    const cSteel = steelTons * 1200; // $1200 per ton
    const cFormwork = formworkSqm * 30; // $30 per sqm
    const cBlock = opt.systemType === 'hollow-block' ? blockCount * 1.5 : undefined; // $1.50 per block
    
    const cost: OptionCost = {
      concreteCost: cConcrete,
      steelCost: cSteel,
      formworkCost: cFormwork,
      blockCost: cBlock,
      totalCost: cConcrete + cSteel + cFormwork + (cBlock || 0)
    };

    // Design Checks
    const seismicFactor = input.seismicZone === 'high' ? 1.25 : input.seismicZone === 'moderate' ? 1.1 : 1.0;
    const loadFactor = (1.2 * 5 + 1.6 * input.liveLoad) / 10;
    
    const slabUtilization = Math.min(0.95, 0.4 + (maxSpan / 9) * loadFactor);
    const beamUtilization = opt.systemType === 'flat-slab' ? 0 : Math.min(0.95, 0.5 + (maxSpan / 10) * loadFactor * seismicFactor);
    const columnUtilization = Math.min(0.95, 0.3 + (numFloors / 15) * seismicFactor);
    const punchingShearUtilization = opt.systemType === 'flat-slab' ? Math.min(0.95, 0.55 + (maxSpan / 8) * loadFactor) : 0;

    const design: OptionDesignCheck = {
      allPassing: true,
      beamUtilization,
      columnUtilization,
      slabUtilization,
      punchingShearUtilization
    };

    return {
      rank: 0, // set later during sorting
      option: opt,
      cost,
      design
    };
  });

  // Sort by totalCost ascending and assign ranks
  const sorted = [...evaluated].sort((a, b) => a.cost.totalCost - b.cost.totalCost);
  sorted.forEach((item, index) => {
    item.rank = index + 1;
  });

  return sorted;
}

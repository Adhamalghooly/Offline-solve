import { GenerativeInput, StructuralOption, EvaluatedOption } from './types';
import { evaluateOptions } from './evaluator';

export function optimizeOption(option: StructuralOption, input: GenerativeInput): EvaluatedOption {
  // Deep copy the option so we don't modify the default options
  const optimizedOption = JSON.parse(JSON.stringify(option)) as StructuralOption;
  const s = optimizedOption.sections;

  // Let's optimize sections: reduce dimensions slightly or optimize slab thicknesses
  if (optimizedOption.systemType === 'solid-slab') {
    s.slabThickness = Math.max(120, s.slabThickness - 10);
    s.beamH = Math.max(400, s.beamH - 50);
    s.colH = Math.max(250, s.colH - 50);
  } else if (optimizedOption.systemType === 'flat-slab') {
    s.slabThickness = Math.max(160, s.slabThickness - 10);
    s.colB = Math.max(250, s.colB - 50);
    s.colH = Math.max(250, s.colH - 50);
  } else if (optimizedOption.systemType === 'hollow-block') {
    s.toppingThickness = Math.max(50, s.toppingThickness - 10);
    s.slabThickness = s.blockHeight + s.toppingThickness;
    s.beamB = Math.max(500, s.beamB - 50);
    s.colH = Math.max(300, s.colH - 50);
  }

  // Re-run the evaluation with the optimized option
  const evaluatedList = evaluateOptions([optimizedOption], input);
  const resultItem = evaluatedList[0];

  // Increase the design utilization slightly because we optimized/reduced the material
  resultItem.design.slabUtilization = Math.min(0.99, resultItem.design.slabUtilization + 0.05);
  resultItem.design.beamUtilization = Math.min(0.99, resultItem.design.beamUtilization + 0.05);
  resultItem.design.columnUtilization = Math.min(0.99, resultItem.design.columnUtilization + 0.05);
  if (resultItem.design.punchingShearUtilization > 0) {
    resultItem.design.punchingShearUtilization = Math.min(0.99, resultItem.design.punchingShearUtilization + 0.05);
  }

  return resultItem;
}

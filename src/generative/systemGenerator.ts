import { GenerativeInput, StructuralOption } from './types';

export function generateStructuralOptions(input: GenerativeInput): StructuralOption[] {
  const maxSpan = input.spanRangeMax || 6;
  const numFloors = input.numFloors || 5;

  const options: StructuralOption[] = [
    {
      id: "solid-slab-opt",
      systemType: "solid-slab",
      label: "Solid Slab with Dropped Beams",
      labelAr: "بلاطة مصمتة مع جسور ساقطة",
      sections: {
        slabThickness: Math.ceil((maxSpan * 1000) / 28 / 10) * 10, // 150mm approx
        blockHeight: 0,
        toppingThickness: 0,
        ribWidth: 0,
        ribSpacing: 0,
        beamB: 250,
        beamH: Math.ceil((maxSpan * 1000) / 12 / 50) * 50, // 500mm approx
        // Column size grows with number of floors
        colB: 300,
        colH: Math.max(300, Math.ceil((numFloors * 70) / 50) * 50) 
      }
    },
    {
      id: "flat-slab-opt",
      systemType: "flat-slab",
      label: "Flat Slab (No Beams)",
      labelAr: "بلاطة مسطحة (بدون جسور سقوط)",
      sections: {
        slabThickness: Math.ceil((maxSpan * 1000) / 22 / 10) * 10, // 200mm approx
        blockHeight: 0,
        toppingThickness: 0,
        ribWidth: 0,
        ribSpacing: 0,
        beamB: 0,
        beamH: 0,
        colB: Math.max(300, Math.ceil((numFloors * 80) / 50) * 50),
        colH: Math.max(300, Math.ceil((numFloors * 80) / 50) * 50)
      }
    },
    {
      id: "hollow-block-opt",
      systemType: "hollow-block",
      label: "One-Way Hollow Block (Hordi)",
      labelAr: "سقف هردي ذو اتجاه واحد",
      sections: {
        slabThickness: 270, // hordi standard 200mm block + 70mm topping
        blockHeight: 200,
        toppingThickness: 70,
        ribWidth: 120,
        ribSpacing: 520, // 400mm block + 120mm rib
        beamB: 600, // hidden beams usually 600-800mm wide
        beamH: 270,
        colB: 300,
        colH: Math.max(350, Math.ceil((numFloors * 75) / 50) * 50)
      }
    }
  ];

  return options;
}

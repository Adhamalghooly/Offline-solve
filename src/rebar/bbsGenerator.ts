import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

export interface BBSRecord {
  elementId: string;
  type: 'beam' | 'column' | 'slab';
  barMark: string;
  diameter: number; // in mm
  shapeCode: string; // e.g., "Straight", "L-Bent", "Stirrup"
  length: number; // in mm
  count: number;
  totalLength: number; // in meters
  weight: number; // in kg (0.00617 * d^2 * L_m)
}

export function generateBBS(
  beams: any[],
  columns: any[],
  slabs: any[],
  beamDesigns: any[],
  columnDesigns: any[],
  slabDesigns: any[]
): BBSRecord[] {
  const records: BBSRecord[] = [];

  const calculateWeight = (dia: number, lenM: number) => {
    return 0.00617 * dia * dia * lenM;
  };

  // 1. Process Beams
  for (const b of beams) {
    const design = beamDesigns?.find(d => d.id === b.id || d.beamId === b.id);
    const lengthMm = b.length || 3000;
    
    // Bottom reinforcement
    const bDia = design?.bottomBarDia || 14;
    const bCount = design?.bottomBarCount || 3;
    const bLen = lengthMm + 400; // adding development length hooks (200mm each end)
    const bTotalM = (bLen * bCount) / 1000;
    records.push({
      elementId: b.id,
      type: 'beam',
      barMark: 'رئيسي سفلي (Bottom)',
      diameter: bDia,
      shapeCode: 'Straight with Ends Hooks',
      length: bLen,
      count: bCount,
      totalLength: bTotalM,
      weight: calculateWeight(bDia, bTotalM)
    });

    // Top reinforcement
    const tDia = design?.topBarDia || 12;
    const tCount = design?.topBarCount || 2;
    const tLen = lengthMm + 400;
    const tTotalM = (tLen * tCount) / 1000;
    records.push({
      elementId: b.id,
      type: 'beam',
      barMark: 'رئيسي علوي (Top)',
      diameter: tDia,
      shapeCode: 'Straight with Ends Hooks',
      length: tLen,
      count: tCount,
      totalLength: tTotalM,
      weight: calculateWeight(tDia, tTotalM)
    });

    // Stirrups (كانات)
    const stirrupDia = design?.stirrupDia || 8;
    const stirrupSpacing = design?.stirrupSpacing || 150; // mm
    const stirrupCount = Math.ceil(lengthMm / stirrupSpacing) + 1;
    // Section perimeter stirrup size: beam.b, beam.h
    const bWidth = b.b || 200;
    const bHeight = b.h || 600;
    const stirrupLen = 2 * (bWidth - 50) + 2 * (bHeight - 50) + 150; // deducting 25mm concrete cover + 150mm hooks
    const stirrupTotalM = (stirrupLen * stirrupCount) / 1000;
    records.push({
      elementId: b.id,
      type: 'beam',
      barMark: 'كانات (Stirrups)',
      diameter: stirrupDia,
      shapeCode: 'Closed Rectangular Stirrup',
      length: stirrupLen,
      count: stirrupCount,
      totalLength: stirrupTotalM,
      weight: calculateWeight(stirrupDia, stirrupTotalM)
    });
  }

  // 2. Process Columns
  for (const col of columns) {
    const design = columnDesigns?.find(d => d.id === col.id || d.columnId === col.id);
    const colLen = col.L || 3000;

    // Longitudinal bars
    const mainDia = design?.barsDia || 14;
    const mainCount = design?.barsCount || 8;
    const mainLen = colLen + 600; // standard lap splice length: 50 * bar diameter approx 600mm
    const mainTotalM = (mainLen * mainCount) / 1000;
    records.push({
      elementId: col.id,
      type: 'column',
      barMark: 'طولي رئيسي (Main Verticals)',
      diameter: mainDia,
      shapeCode: 'Straight Lap Splice',
      length: mainLen,
      count: mainCount,
      totalLength: mainTotalM,
      weight: calculateWeight(mainDia, mainTotalM)
    });

    // Links / Ties (الأساور / الكانات)
    const tieDia = design?.stirrupDia || 8;
    const tieSpacing = design?.stirrupSpacing || 150;
    const tieCount = Math.ceil(colLen / tieSpacing) + 1;
    const colB = col.b || 300;
    const colH = col.h || 600;
    const tieLen = 2 * (colB - 60) + 2 * (colH - 60) + 150; // using 30mm cover
    const tieTotalM = (tieLen * tieCount) / 1000;
    records.push({
      elementId: col.id,
      type: 'column',
      barMark: 'أساور كانات (Column Ties)',
      diameter: tieDia,
      shapeCode: 'Closed Rectangular Tie',
      length: tieLen,
      count: tieCount,
      totalLength: tieTotalM,
      weight: calculateWeight(tieDia, tieTotalM)
    });
  }

  // 3. Process Slabs
  for (const s of slabs) {
    const design = slabDesigns?.find(d => d.id === s.id || d.slabId === s.id);
    // Area dimensions
    const width = Math.abs(s.x2 - s.x1) * 1000 || 4000; // in mm
    const height = Math.abs(s.y2 - s.y1) * 1000 || 4000; // in mm

    // Bottom Mesh - Direction X
    const xDia = s.vertices ? 10 : (design?.phiMain || 10);
    const xSpacing = design?.spacingX || 150; // mm
    const xCount = Math.ceil(height / xSpacing) + 1;
    const xLen = width + 200; // adding hooks
    const xTotalM = (xLen * xCount) / 1000;
    records.push({
      elementId: s.id,
      type: 'slab',
      barMark: 'شبكة سفلية اتجاه X (Slab Bottom X)',
      diameter: xDia,
      shapeCode: 'Straight with End Hook',
      length: xLen,
      count: xCount,
      totalLength: xTotalM,
      weight: calculateWeight(xDia, xTotalM)
    });

    // Bottom Mesh - Direction Y
    const yDia = s.vertices ? 10 : (design?.phiMain || 10);
    const ySpacing = design?.spacingY || 150;
    const yCount = Math.ceil(width / ySpacing) + 1;
    const yLen = height + 200;
    const yTotalM = (yLen * yCount) / 1000;
    records.push({
      elementId: s.id,
      type: 'slab',
      barMark: 'شبكة سفلية اتجاه Y (Slab Bottom Y)',
      diameter: yDia,
      shapeCode: 'Straight with End Hook',
      length: yLen,
      count: yCount,
      totalLength: yTotalM,
      weight: calculateWeight(yDia, yTotalM)
    });
  }

  return records;
}

export function exportBBSToPDF(records: BBSRecord[], filename: string) {
  const doc = new jsPDF();

  // Add Arabic fonts compatibility / fallback
  doc.setFont("helvetica", "normal");

  // Title
  doc.setFontSize(16);
  doc.text("BAR BENDING SCHEDULE (BBS)", 105, 15, { align: "center" });
  doc.setFontSize(10);
  doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 105, 21, { align: "center" });

  const headers = [
    ["Element", "Description", "Dia (mm)", "Shape Type", "Length/Bar (mm)", "Quantity", "Total Length (m)", "Weight (kg)"]
  ];

  const body = records.map(r => [
    r.elementId,
    r.barMark,
    r.diameter.toString(),
    r.shapeCode,
    Math.round(r.length).toString(),
    r.count.toString(),
    r.totalLength.toFixed(2),
    r.weight.toFixed(2)
  ]);

  // Compute grand total weight
  const totalWeight = records.reduce((sum, r) => sum + r.weight, 0);
  const totalLen = records.reduce((sum, r) => sum + r.totalLength, 0);

  // Append total row
  body.push([
    "TOTAL",
    "Grand Total Summary",
    "-",
    "-",
    "-",
    "-",
    totalLen.toFixed(2),
    totalWeight.toFixed(2)
  ]);

  autoTable(doc, {
    startY: 28,
    head: headers,
    body: body,
    theme: "striped",
    headStyles: { fillColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [243, 244, 246] },
    styles: { fontSize: 8, cellPadding: 2, font: "helvetica" },
    columnStyles: {
      0: { fontStyle: "bold" },
      7: { fontStyle: "bold" }
    }
  });

  doc.save(`${filename}.pdf`);
}

export function exportBBSToExcel(records: BBSRecord[], filename: string) {
  const wsData = [
    ["Element ID", "Bar Description", "Diameter (mm)", "Shape Style", "Single Bar Length (mm)", "Quantity", "Total Length (m)", "Total Weight (kg)"]
  ];

  records.forEach(r => {
    wsData.push([
      r.elementId,
      r.barMark,
      r.diameter.toString(),
      r.shapeCode,
      Math.round(r.length).toString(),
      r.count.toString(),
      r.totalLength.toFixed(2),
      r.weight.toFixed(2)
    ]);
  });

  const totalWeight = records.reduce((sum, r) => sum + r.weight, 0);
  const totalLen = records.reduce((sum, r) => sum + r.totalLength, 0);
  wsData.push(["TOTAL", "Grand Total Summary", "", "", "", "", totalLen.toFixed(2), totalWeight.toFixed(2)]);

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(wsData);
  XLSX.utils.book_append_sheet(wb, ws, "BBS Schedule");
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

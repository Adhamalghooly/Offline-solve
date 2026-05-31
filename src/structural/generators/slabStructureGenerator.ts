import { ModelManager } from "../model/modelManager";

export interface SlabData {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  vertices?: { x: number; y: number }[];
}

export function generateStructureFromSlabs(
  modelManager: ModelManager,
  slabs: SlabData[],
  beamSection: any,
  colSection: any,
  slabThickness: number,
  colHeight: number
) {
  // Clear any existing elements or nodes in model manager
  modelManager.clear();

  // Re-create dynamic beam and column sections inside model manager
  const beamSec = modelManager.createSection(
    beamSection?.name || 'B-default', 
    beamSection?.b ?? 200, 
    beamSection?.h ?? 600, 
    'beam'
  );
  const colSec = modelManager.createSection(
    colSection?.name || 'C-default', 
    colSection?.b ?? 300, 
    colSection?.h ?? 600, 
    'column'
  );

  const getOrCreateNode = (x: number, y: number, z: number) => {
    const eps = 0.05; // 50mm coordinate matching threshold
    const nodes = modelManager.getAllNodes();
    const existing = nodes.find(n => Math.abs(n.x - x) < eps && Math.abs(n.y - y) < eps && Math.abs(n.z - z) < eps);
    if (existing) return existing;
    return modelManager.createNode(x, y, z);
  };

  for (const slab of slabs) {
    let pts: { x: number; y: number }[] = [];
    if (slab.vertices && slab.vertices.length >= 3) {
      pts = slab.vertices;
    } else {
      pts = [
        { x: slab.x1, y: slab.y1 },
        { x: slab.x2, y: slab.y1 },
        { x: slab.x2, y: slab.y2 },
        { x: slab.x1, y: slab.y2 },
      ];
    }

    const slabNodes = pts.map(p => getOrCreateNode(p.x, p.y, 0));

    // Create Slab / Area element
    modelManager.createArea(slabNodes.map(n => n.id), slabThickness);

    // Create columns under each corner node
    for (const node of slabNodes) {
      const botNode = getOrCreateNode(node.x, node.y, -colHeight);
      
      const existingCol = modelManager.getAllFrames().find(
        f => f.type === 'column' && 
        ((f.nodeI === botNode.id && f.nodeJ === node.id) || (f.nodeI === node.id && f.nodeJ === botNode.id))
      );
      if (!existingCol) {
        modelManager.createColumn(botNode.id, node.id, colSec.id);
        // Fixed support by default for base nodes
        modelManager.setNodeRestraints(botNode.id, ['ux', 'uy', 'uz', 'rx', 'ry', 'rz']);
      }
    }

    // Create beams connecting adjacent corner nodes
    for (let i = 0; i < slabNodes.length; i++) {
      const nodeA = slabNodes[i];
      const nodeB = slabNodes[(i + 1) % slabNodes.length];

      const existingBeam = modelManager.getAllFrames().find(
        f => f.type === 'beam' && 
        ((f.nodeI === nodeA.id && f.nodeJ === nodeB.id) || (f.nodeI === nodeB.id && f.nodeJ === nodeA.id))
      );
      if (!existingBeam) {
        modelManager.createBeam(nodeA.id, nodeB.id, beamSec.id);
      }
    }
  }
}

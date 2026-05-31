export interface Node {
  id: string;
  x: number;
  y: number;
  z: number;
  restraints: string[];
}

export interface Section {
  id: string;
  name: string;
  b: number;
  h: number;
  type: 'beam' | 'column';
}

export interface Frame {
  id: string;
  nodeI: string;
  nodeJ: string;
  sectionId: string;
  type: 'beam' | 'column';
}

export interface Area {
  id: string;
  nodes: string[];
  thickness: number;
}

export class ModelManager {
  private nodes: Node[] = [];
  private sections: Section[] = [];
  private frames: Frame[] = [];
  private areas: Area[] = [];

  private nodeCount = 0;
  private frameCount = 0;
  private areaCount = 0;
  private sectionCount = 0;

  clear() {
    this.nodes = [];
    this.sections = [];
    this.frames = [];
    this.areas = [];
    this.nodeCount = 0;
    this.frameCount = 0;
    this.areaCount = 0;
    this.sectionCount = 0;
  }

  createNode(x: number, y: number, z: number): Node {
    this.nodeCount++;
    const node: Node = {
      id: `N${this.nodeCount}`,
      x,
      y,
      z,
      restraints: []
    };
    this.nodes.push(node);
    return node;
  }

  getNode(id: string): Node | undefined {
    return this.nodes.find(n => n.id === id);
  }

  deleteNode(id: string) {
    this.nodes = this.nodes.filter(n => n.id !== id);
    this.frames = this.frames.filter(f => f.nodeI !== id && f.nodeJ !== id);
    this.areas = this.areas.filter(a => !a.nodes.includes(id));
  }

  createSection(name: string, b: number, h: number, type: 'beam' | 'column'): Section {
    this.sectionCount++;
    const sec: Section = {
      id: `SEC${this.sectionCount}`,
      name,
      b,
      h,
      type
    };
    this.sections.push(sec);
    return sec;
  }

  getAllSections(): Section[] {
    return this.sections;
  }

  createBeam(nodeI: string, nodeJ: string, sectionId: string): Frame {
    this.frameCount++;
    const frame: Frame = {
      id: `F${this.frameCount}`,
      nodeI,
      nodeJ,
      sectionId,
      type: 'beam'
    };
    this.frames.push(frame);
    return frame;
  }

  createColumn(nodeI: string, nodeJ: string, sectionId: string): Frame {
    this.frameCount++;
    const frame: Frame = {
      id: `F${this.frameCount}`,
      nodeI,
      nodeJ,
      sectionId,
      type: 'column'
    };
    this.frames.push(frame);
    return frame;
  }

  getFrame(id: string): Frame | undefined {
    return this.frames.find(f => f.id === id);
  }

  deleteElement(id: string) {
    this.frames = this.frames.filter(f => f.id !== id);
  }

  deleteArea(id: string) {
    this.areas = this.areas.filter(a => a.id !== id);
  }

  updateFrameSection(frameId: string, b: number, h: number) {
    const frame = this.getFrame(frameId);
    if (!frame) return;
    const existingSec = this.sections.find(s => s.id === frame.sectionId);
    if (existingSec) {
      existingSec.b = b;
      existingSec.h = h;
    } else {
      const newSec = this.createSection(`${frame.type.toUpperCase()}_U`, b, h, frame.type);
      frame.sectionId = newSec.id;
    }
  }

  updateAreaThickness(areaId: string, thickness: number) {
    const area = this.areas.find(a => a.id === areaId);
    if (area) {
      area.thickness = thickness;
    }
  }

  setNodeRestraints(nodeId: string, restraints: string[]) {
    const node = this.getNode(nodeId);
    if (node) {
      node.restraints = restraints;
    }
  }

  getAllNodes(): Node[] {
    return this.nodes;
  }

  getAllFrames(): Frame[] {
    return this.frames;
  }

  getAllAreas(): Area[] {
    return this.areas;
  }

  getStats() {
    return {
      nodes: this.nodes.length,
      beams: this.frames.filter(f => f.type === 'beam').length,
      columns: this.frames.filter(f => f.type === 'column').length,
      areas: this.areas.length
    };
  }

  createArea(nodes: string[], thickness: number): Area {
    this.areaCount++;
    const area: Area = {
      id: `A${this.areaCount}`,
      nodes,
      thickness
    };
    this.areas.push(area);
    return area;
  }
}

import type { Column, Beam, FrameResult } from '@/lib/structuralEngine';

interface BeamFaceSamplingInput {
  span: number;
  stations?: number[];
  momentLeft: number;
  momentRight: number;
  halfColLeft: number;
  halfColRight: number;
  releaseLeft?: boolean;
  releaseRight?: boolean;
}

interface BeamFaceSamplingResult {
  Mleft: number;
  Mright: number;
  stations?: number[];
}

export function getEndpointColumnHalfWidth(
  columns: Column[],
  x: number,
  y: number,
  isHoriz: boolean,
  tolerance = 0.10,
): number {
  const matchedColumn = columns.find((column) => {
    if (column.isRemoved) return false;

    const θ = ((column.orientAngle ?? 0) * Math.PI) / 180;
    const cos = Math.cos(θ);
    const sin = Math.sin(θ);

    const dx = x - column.x;
    const dy = y - column.y;

    const xLocal = dx * cos + dy * sin;
    const yLocal = -dx * sin + dy * cos;

    // Check if point is inside the rotated bounding box plus tolerance
    const halfB = column.b / 2000 + tolerance;
    const halfH = column.h / 2000 + tolerance;

    return Math.abs(xLocal) <= halfB && Math.abs(yLocal) <= halfH;
  });

  if (!matchedColumn) return 0;
  // Account for column orientAngle (ACI 318-19 §6.3.2.1 rigid end offset).
  // orientAngle=0°: b along X, h along Y.
  // orientAngle=90°: b along Y, h along X.
  // General case: bounding-box half-extent in beam direction.
  const θ = ((matchedColumn.orientAngle ?? 0) * Math.PI) / 180;
  const bHalf = matchedColumn.b / 2000;
  const hHalf = matchedColumn.h / 2000;
  return isHoriz
    ? Math.abs(bHalf * Math.cos(θ)) + Math.abs(hHalf * Math.sin(θ))
    : Math.abs(bHalf * Math.sin(θ)) + Math.abs(hHalf * Math.cos(θ));
}

export function sampleBeamEndMomentsAtPhysicalFaces({
  span,
  stations,
  momentLeft,
  momentRight,
  halfColLeft,
  halfColRight,
  releaseLeft = false,
  releaseRight = false,
}: BeamFaceSamplingInput): BeamFaceSamplingResult {
  const normalizeSupportMoment = (
    sampledMoment: number,
    fallbackMoment: number,
    hasColumn: boolean,
    isReleased: boolean,
  ) => {
    if (isReleased) return 0;
    const moment = Number.isFinite(sampledMoment) ? sampledMoment : fallbackMoment;
    if (hasColumn && moment > 0) return 0;
    return moment;
  };

  if (!stations || stations.length < 2 || span <= 1e-9) {
    return {
      Mleft: normalizeSupportMoment(momentLeft, momentLeft, halfColLeft > 1e-6, releaseLeft),
      Mright: normalizeSupportMoment(momentRight, momentRight, halfColRight > 1e-6, releaseRight),
      stations,
    };
  }

  const nSeg = stations.length - 1;
  const sampleAt = (xCC: number) => {
    const xc = Math.max(0, Math.min(span, xCC));
    const t = (xc / span) * nSeg;
    const i0 = Math.max(0, Math.min(nSeg - 1, Math.floor(t)));
    const frac = t - i0;
    return stations[i0] * (1 - frac) + stations[i0 + 1] * frac;
  };

  const hasLeftCol = halfColLeft > 1e-6;
  const hasRightCol = halfColRight > 1e-6;

  const faceLeftRaw = hasLeftCol ? sampleAt(halfColLeft) : stations[0];
  const faceRightRaw = hasRightCol ? sampleAt(span - halfColRight) : stations[stations.length - 1];
  const faceLeft = normalizeSupportMoment(faceLeftRaw, momentLeft, hasLeftCol, releaseLeft);
  const faceRight = normalizeSupportMoment(faceRightRaw, momentRight, hasRightCol, releaseRight);

  const faceStations = [...stations];
  faceStations[0] = faceLeft;
  faceStations[faceStations.length - 1] = faceRight;

  return {
    Mleft: faceLeft,
    Mright: faceRight,
    stations: faceStations,
  };
}

export function postprocessFrameResultsForColumnFaces(
  frameResults: FrameResult[],
  columns: Column[],
  beams: Beam[],
  effectiveFrameEndReleases?: Record<string, {
    nodeI: { rz: boolean };
    nodeJ: { rz: boolean };
  }>
): FrameResult[] {
  const beamsMap = new Map(beams.map(b => [b.id, b]));

  return frameResults.map(fr => {
    const adjustedBeams = fr.beams.map(b => {
      const beam = beamsMap.get(b.beamId);
      if (!beam) return b;

      const isHoriz = beam.direction === 'horizontal';
      const halfColLeft = getEndpointColumnHalfWidth(columns, beam.x1, beam.y1, isHoriz);
      const halfColRight = getEndpointColumnHalfWidth(columns, beam.x2, beam.y2, isHoriz);

      // Check end releases
      let releaseLeft = false;
      let releaseRight = false;
      if (effectiveFrameEndReleases) {
        const posKey = `${beam.x1.toFixed(3)}_${beam.y1.toFixed(3)}_${beam.x2.toFixed(3)}_${beam.y2.toFixed(3)}`;
        const posKeyRev = `${beam.x2.toFixed(3)}_${beam.y2.toFixed(3)}_${beam.x1.toFixed(3)}_${beam.y1.toFixed(3)}`;
        const rel = effectiveFrameEndReleases[posKey] || effectiveFrameEndReleases[posKeyRev];
        if (rel) {
          const isReversed = !!effectiveFrameEndReleases[posKeyRev] && !effectiveFrameEndReleases[posKey];
          releaseLeft = isReversed ? rel.nodeJ.rz : rel.nodeI.rz;
          releaseRight = isReversed ? rel.nodeI.rz : rel.nodeJ.rz;
        }
      }

      const sampled = sampleBeamEndMomentsAtPhysicalFaces({
        span: b.span,
        stations: b.momentStations,
        momentLeft: b.Mleft,
        momentRight: b.Mright,
        halfColLeft,
        halfColRight,
        releaseLeft,
        releaseRight,
      });

      return {
        ...b,
        Mleft: sampled.Mleft,
        Mright: sampled.Mright,
        momentStations: sampled.stations,
      };
    });

    return {
      ...fr,
      beams: adjustedBeams,
    };
  });
}
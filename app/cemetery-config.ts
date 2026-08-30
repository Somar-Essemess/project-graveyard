export type InscriptionAlignment = 'left' | 'center' | 'right';

export interface CemeteryInscription {
  x: number;
  y: number;
  width: number;
  height: number;
  textAlign: InscriptionAlignment;
  maxFontSize: number;
  rotation?: number;
}

export interface CemeteryPlot {
  plotId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  inscription: CemeteryInscription;
  zIndex: number;
}

export interface CemeteryGate {
  x: number;
  y: number;
  width: number;
  height: number;
  destinationAreaId: string | null;
}

export interface CemeteryArea {
  id: string;
  name: string;
  background: string;
  aspectRatio: number;
  plots: CemeteryPlot[];
  gate: CemeteryGate;
}

const inscription = (
  x: number,
  y: number,
  width: number,
  height: number,
  maxFontSize: number,
  rotation = 0,
  textAlign: InscriptionAlignment = 'center',
): CemeteryInscription => ({ x, y, width, height, textAlign, maxFontSize, rotation });

// Percentages are measured against the locked 1264 × 848 master artwork.
// Plot ids stay independent from their visual positions so existing database rows remain valid.
export const DEPRECATED_GARDENS_PLOTS: CemeteryPlot[] = [
  { plotId: 'old-yard-01', x: 37.2, y: 54.2, width: 6.8, height: 18.5, inscription: inscription(27, 31, 46, 42, 8.8), zIndex: 61 },
  { plotId: 'old-yard-02', x: 45.1, y: 52.2, width: 6.5, height: 17, inscription: inscription(27, 31, 46, 42, 8.2), zIndex: 59 },
  { plotId: 'old-yard-03', x: 12.1, y: 52.2, width: 6.5, height: 16.5, inscription: inscription(27, 31, 46, 42, 8), zIndex: 58 },
  { plotId: 'old-yard-04', x: 94.1, y: 69.2, width: 8.8, height: 25, inscription: inscription(27, 30, 46, 39, 9.2), zIndex: 78 },
  { plotId: 'old-yard-05', x: 3.3, y: 55.6, width: 5.3, height: 17, inscription: inscription(27, 42, 46, 30, 5.8), zIndex: 63 },
  { plotId: 'old-yard-06', x: 70.2, y: 53.8, width: 7.4, height: 19, inscription: inscription(22, 74, 56, 17, 5.8), zIndex: 60 },
  { plotId: 'old-yard-07', x: 87.1, y: 58.8, width: 6.6, height: 18, inscription: inscription(25, 31, 50, 42, 8.5), zIndex: 66 },
  { plotId: 'old-yard-08', x: 74.5, y: 44.1, width: 6, height: 27, inscription: inscription(35, 27, 35, 42, 6.2, 8), zIndex: 55 },
  { plotId: 'old-yard-09', x: 69, y: 67.8, width: 7.6, height: 22, inscription: inscription(23, 74, 54, 17, 5.8), zIndex: 74 },
  { plotId: 'old-yard-10', x: 9.4, y: 64.8, width: 16, height: 13.5, inscription: inscription(8, 42, 84, 35, 8.2), zIndex: 71 },
  { plotId: 'old-yard-11', x: 36.2, y: 68.8, width: 15.5, height: 13, inscription: inscription(17, 28, 66, 38, 7.2, 4), zIndex: 73 },
  { plotId: 'old-yard-12', x: 9, y: 78.2, width: 15.5, height: 15, inscription: inscription(18, 41, 64, 25, 7), zIndex: 81 },
  { plotId: 'old-yard-13', x: 18.8, y: 51.2, width: 3.6, height: 13, inscription: inscription(23, 27, 54, 47, 5.2), zIndex: 57 },
  { plotId: 'old-yard-14', x: 27.2, y: 47.3, width: 3.5, height: 11, inscription: inscription(24, 29, 52, 44, 4.5), zIndex: 51 },
  { plotId: 'old-yard-15', x: 51.8, y: 49.2, width: 3.6, height: 12, inscription: inscription(24, 26, 52, 48, 4.8), zIndex: 53 },
  { plotId: 'old-yard-16', x: 60.6, y: 46.5, width: 3.5, height: 10, inscription: inscription(25, 29, 50, 44, 4.3), zIndex: 49 },
  { plotId: 'old-yard-17', x: 86.2, y: 49.8, width: 4.3, height: 14, inscription: inscription(26, 31, 48, 42, 5.5), zIndex: 54 },
  { plotId: 'old-yard-18', x: 92, y: 46.6, width: 4.2, height: 13, inscription: inscription(27, 31, 46, 42, 5), zIndex: 52 },
];

export const CEMETERY_AREA: CemeteryArea = {
  id: 'old-yard',
  name: 'The Deprecated Gardens',
  background: '/cemetery-section-01.jpg',
  aspectRatio: 1264 / 848,
  plots: DEPRECATED_GARDENS_PLOTS,
  gate: {
    x: 82.2,
    y: 34.5,
    width: 10.5,
    height: 22,
    destinationAreaId: 'deeper-graveyard',
  },
};

export const CEMETERY_PLOTS = CEMETERY_AREA.plots;

export function getPlotLocationLabel(area: CemeteryArea, plotId: string) {
  const plotNumber = plotId.match(/(\d+)$/)?.[1] ?? plotId;
  return `${area.name} · Plot ${plotNumber}`;
}

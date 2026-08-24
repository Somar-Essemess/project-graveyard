export type GraveDesign =
  | 'rounded'
  | 'peaked'
  | 'slab'
  | 'cross'
  | 'tablet'
  | 'obelisk';

export interface PlotPosition {
  id: string;
  zone: string;
  row: number;
  column: number;
}

export interface Grave {
  id: string;
  plotId: string;
  projectName: string;
  repoUrl: string;
  born: string;
  story: string;
  cause: string;
  customCause?: string | null;
  burialDate: string;
  design: GraveDesign;
  epitaph?: string;
}

export interface BurialFormData {
  projectName: string;
  repoUrl: string;
  born: string;
  story: string;
  cause: string;
  customCause: string;
  design: GraveDesign;
}

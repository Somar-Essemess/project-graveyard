export type GraveDesign =
  | 'rounded'
  | 'peaked'
  | 'slab'
  | 'cross'
  | 'tablet'
  | 'obelisk';

export type RepositoryChoice = '' | 'has-repository' | 'no-repository';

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
  repositoryUrl: string | null;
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
  repositoryChoice: RepositoryChoice;
  repositoryUrl: string;
  born: string;
  story: string;
  cause: string;
  customCause: string;
  design: GraveDesign;
}

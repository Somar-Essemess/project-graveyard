import type { PostgrestError } from '@supabase/supabase-js';
import { CAUSES, DESIGNS, PLOT_IDS, validateBurialForm } from '../data';
import type { BurialFormData, Grave } from '../types';
import { getSupabaseClient } from './supabase';

interface GraveRow {
  id: string;
  project_name: string;
  repository_url: string | null;
  born_from: string;
  life_story: string;
  cause_of_death: string;
  custom_cause: string | null;
  headstone_type: string;
  plot_id: string;
  buried_at: string;
  created_at: string;
}

export class PlotAlreadyTakenError extends Error {
  constructor() {
    super('That burial plot has already been taken. Please choose another empty plot.');
  }
}

function isUniquePlotError(error: PostgrestError) {
  return error.code === '23505' && (
    error.message.toLowerCase().includes('plot_id') ||
    error.details?.toLowerCase().includes('plot_id')
  );
}

function mapGrave(row: GraveRow): Grave {
  const customCause = row.custom_cause?.trim() || null;
  const design = DESIGNS.find((candidate) => candidate.id === row.headstone_type)?.id ?? 'rounded';
  return {
    id: row.id,
    plotId: row.plot_id,
    projectName: row.project_name,
    repositoryUrl: row.repository_url,
    born: row.born_from,
    story: row.life_story,
    cause: row.cause_of_death === 'Other' && customCause ? customCause : row.cause_of_death,
    customCause,
    burialDate: row.buried_at,
    design,
  };
}

export async function fetchGraves(): Promise<Grave[]> {
  const { data, error } = await getSupabaseClient()
    .from('graves')
    .select('*')
    .order('buried_at', { ascending: true });

  if (error) throw new Error('The graves could not be loaded. Please try again.');
  return ((data ?? []) as GraveRow[]).map(mapGrave);
}

export async function insertGrave(plotId: string, form: BurialFormData): Promise<Grave> {
  const validationError = validateBurialForm(form);
  if (validationError) throw new Error(validationError);
  if (!PLOT_IDS.includes(plotId)) throw new Error('Choose a valid burial plot.');
  if (!(CAUSES as readonly string[]).includes(form.cause)) throw new Error('Choose a valid cause of death.');
  if (!DESIGNS.some((design) => design.id === form.design)) throw new Error('Choose a valid gravestone design.');

  const row = {
    project_name: form.projectName.trim(),
    repository_url: form.repositoryChoice === 'has-repository' ? form.repositoryUrl.trim() : null,
    born_from: form.born.trim(),
    life_story: form.story.trim(),
    cause_of_death: form.cause,
    custom_cause: form.cause === 'Other' ? form.customCause.trim() : null,
    headstone_type: form.design,
    plot_id: plotId,
  };

  const { data, error } = await getSupabaseClient()
    .from('graves')
    .insert(row)
    .select('*')
    .single();

  if (error) {
    if (isUniquePlotError(error)) throw new PlotAlreadyTakenError();
    throw new Error('The project could not be buried. Please check the form and try again.');
  }

  return mapGrave(data as GraveRow);
}

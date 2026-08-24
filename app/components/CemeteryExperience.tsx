'use client';

import { useEffect, useMemo, useState } from 'react';
import { PLOTS, SEED_GRAVES, STORAGE_KEY } from '../data';
import type { BurialFormData, Grave } from '../types';
import { BurialDialog } from './BurialDialog';
import { GraveDetails } from './GraveDetails';
import { Gravestone } from './Gravestone';

function loadSavedGraves(): Grave[] {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved) as Grave[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CemeteryExperience() {
  const [customGraves, setCustomGraves] = useState<Grave[]>([]);
  const [selectedGrave, setSelectedGrave] = useState<Grave | null>(null);
  const [selectedPlot, setSelectedPlot] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => setCustomGraves(loadSavedGraves()), []);

  const graves = useMemo(() => [...SEED_GRAVES, ...customGraves], [customGraves]);
  const graveByPlot = useMemo(() => new Map(graves.map((grave) => [grave.plotId, grave])), [graves]);

  const handleBury = (form: BurialFormData) => {
    if (!selectedPlot || graveByPlot.has(selectedPlot)) return;

    const grave: Grave = {
      id: globalThis.crypto?.randomUUID?.() ?? `grave-${Date.now()}`,
      plotId: selectedPlot,
      projectName: form.projectName.trim(),
      repoUrl: form.repoUrl.trim(),
      born: form.born.trim(),
      story: form.story.trim(),
      cause: form.cause === 'Other' ? form.customCause.trim() : form.cause,
      burialDate: new Date().toISOString(),
      design: form.design,
    };

    const nextGraves = [...customGraves, grave];
    setCustomGraves(nextGraves);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextGraves));
    setSelectedPlot(null);
    setAnnouncement(`${grave.projectName} has been laid to rest.`);
    window.setTimeout(() => setSelectedGrave(grave), 350);
  };

  return (
    <main className="site-shell">
      <header className="masthead">
        <a className="brand" href="#top" aria-label="Project Graveyard home">
          <span className="brand-mark">PG</span>
          <span>Project Graveyard</span>
        </a>
        <p className="visitor-note">{graves.length} projects resting · Open eternally</p>
      </header>

      <section className="hero" id="top" aria-labelledby="page-title">
        <p className="eyebrow">A final resting place for side projects</p>
        <h1 id="page-title">Every repo deserves<br />a proper goodbye.</h1>
        <p className="hero-copy">
          Wander among the ideas that almost made it. Pay your respects, or find an empty plot for one of your own.
        </p>
        <a className="enter-button" href="#cemetery">Enter the cemetery <span aria-hidden="true">↓</span></a>
      </section>

      <section className="cemetery" id="cemetery" aria-label="Project cemetery">
        <div className="moon" aria-hidden="true" />
        <div className="stars" aria-hidden="true">· ✦ · · ✧ · ✦ · ·</div>
        <div className="cloud cloud-one" aria-hidden="true" />
        <div className="cloud cloud-two" aria-hidden="true" />
        <div className="tree tree-left" aria-hidden="true"><i /><i /><i /><b /></div>
        <div className="tree tree-right" aria-hidden="true"><i /><i /><i /><b /></div>

        <div className="gate" aria-label="Cemetery entrance">
          <div className="gate-sign">REST IN CODE</div>
          <div className="gate-post gate-post-left" />
          <div className="gate-post gate-post-right" />
          <div className="gate-bars" aria-hidden="true" />
        </div>

        <div className="grounds">
          <div className="path" aria-hidden="true" />
          <p className="grounds-instruction"><span aria-hidden="true">✦</span> Select a grave to remember it. Select an empty plot to bury a project.</p>
          <div className="plot-grid">
            {PLOTS.map((plot) => {
              const grave = graveByPlot.get(plot.id);
              return (
                <article
                  className={`plot ${grave ? 'occupied' : 'empty'}`}
                  key={plot.id}
                  data-zone={plot.zone}
                  data-row={plot.row}
                  data-column={plot.column}
                >
                  {grave ? (
                    <Gravestone grave={grave} design={grave.design} onClick={() => setSelectedGrave(grave)} />
                  ) : (
                    <button className="empty-marker" type="button" onClick={() => setSelectedPlot(plot.id)} aria-label={`Choose empty burial plot ${plot.id}`}>
                      <span>+</span>
                      Empty plot
                    </button>
                  )}
                  <span className="plot-dirt" aria-hidden="true" />
                  <span className="plot-grass plot-grass-left" aria-hidden="true">〽</span>
                  <span className="plot-grass plot-grass-right" aria-hidden="true">〽</span>
                </article>
              );
            })}
          </div>
          <footer className="cemetery-footer">
            <p>All projects remembered locally on this device.</p>
            <a href="#top">Back to the living ↑</a>
          </footer>
        </div>
      </section>

      <p className="sr-only" aria-live="polite">{announcement}</p>

      {selectedGrave && <GraveDetails grave={selectedGrave} onClose={() => setSelectedGrave(null)} />}
      {selectedPlot && <BurialDialog plotId={selectedPlot} onClose={() => setSelectedPlot(null)} onBury={handleBury} />}
    </main>
  );
}

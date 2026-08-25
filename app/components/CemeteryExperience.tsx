'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { PLOTS } from '../data';
import { fetchGraves, insertGrave, PlotAlreadyTakenError } from '../lib/graves';
import type { BurialFormData, Grave } from '../types';
import { BurialDialog } from './BurialDialog';
import { GraveDetails } from './GraveDetails';
import { Gravestone } from './Gravestone';

export function CemeteryExperience() {
  const [graves, setGraves] = useState<Grave[]>([]);
  const [selectedGrave, setSelectedGrave] = useState<Grave | null>(null);
  const [selectedPlot, setSelectedPlot] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadSharedGraves = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      setGraves(await fetchGraves());
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'The graves could not be loaded. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSharedGraves();
  }, [loadSharedGraves]);

  const graveByPlot = useMemo(() => new Map(graves.map((grave) => [grave.plotId, grave])), [graves]);
  const cemeteryReady = !isLoading && !loadError;

  const handleBury = async (form: BurialFormData) => {
    if (!selectedPlot) throw new Error('Choose an empty burial plot.');
    if (graveByPlot.has(selectedPlot)) throw new PlotAlreadyTakenError();

    try {
      const grave = await insertGrave(selectedPlot, form);
      setGraves((current) => [...current.filter((item) => item.plotId !== grave.plotId), grave]);
      setSelectedPlot(null);
      setAnnouncement(`${grave.projectName} has been laid to rest.`);
      window.setTimeout(() => setSelectedGrave(grave), 350);
    } catch (error) {
      if (error instanceof PlotAlreadyTakenError) {
        await loadSharedGraves();
      }
      throw error;
    }
  };

  return (
    <main className="site-shell">
      <header className="masthead">
        <a className="brand" href="#top" aria-label="Project Graveyard home">
          <span className="brand-mark">PG</span>
          <span>Project Graveyard</span>
        </a>
        <p className="visitor-note">
          {isLoading ? 'Opening the gates…' : loadError ? 'Cemetery unavailable' : `${graves.length} projects resting · Open eternally`}
        </p>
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
        <div className="far-cemetery" aria-hidden="true">
          <span /><span /><span /><span /><span /><span /><span />
        </div>

        <div className="gate" aria-label="Cemetery entrance">
          <div className="gate-sign">REST IN CODE</div>
          <div className="gate-post gate-post-left" />
          <div className="gate-post gate-post-right" />
          <div className="gate-bars" aria-hidden="true" />
          <div className="crow" aria-hidden="true">
            <span className="crow-body" />
            <span className="crow-head" />
            <span className="crow-tail" />
            <span className="crow-feet" />
          </div>
          <div className="cemetery-lantern" aria-hidden="true"><span /></div>
        </div>

        <div className="grounds">
          <div className="cemetery-background" aria-hidden="true">
            <span className="iron-fence fence-left" />
            <span className="iron-fence fence-right" />
            <span className="distant-stone distant-stone-one" />
            <span className="distant-stone distant-stone-two" />
            <span className="distant-stone distant-stone-three" />
            <span className="distant-stone distant-stone-four" />
            <span className="edge-shrub edge-shrub-left" />
            <span className="edge-shrub edge-shrub-right" />
            <div className="background-graves">
              <span className="background-grave background-grave-one" />
              <span className="background-grave background-grave-two" />
              <span className="background-grave background-grave-three" />
              <span className="background-grave background-grave-four" />
              <span className="background-grave background-grave-five" />
              <span className="background-grave background-grave-six" />
              <span className="background-grave background-grave-seven" />
              <span className="background-grave background-grave-eight" />
              <span className="background-grave background-grave-nine" />
              <span className="background-grave background-grave-ten" />
              <span className="background-grave background-grave-eleven" />
              <span className="background-grave background-grave-twelve" />
              <span className="background-grave background-grave-thirteen" />
              <span className="background-grave background-grave-fourteen" />
            </div>
            <div className="terrain-ridges">
              <span className="terrain-ridge terrain-ridge-one" />
              <span className="terrain-ridge terrain-ridge-two" />
              <span className="terrain-ridge terrain-ridge-three" />
            </div>
          </div>
          <div className="path" aria-hidden="true" />
          <div className="ground-details" aria-hidden="true">
            <span className="ground-patch patch-one" />
            <span className="ground-patch patch-two" />
            <span className="ground-patch patch-three" />
            <span className="weed weed-one" />
            <span className="weed weed-two" />
            <span className="weed weed-three" />
            <span className="weed weed-four" />
            <span className="fallen-leaf leaf-one" />
            <span className="fallen-leaf leaf-two" />
            <span className="fallen-leaf leaf-three" />
            <span className="fallen-leaf leaf-four" />
          </div>
          <div className="ground-fog fog-one" aria-hidden="true" />
          <div className="ground-fog fog-two" aria-hidden="true" />
          <div className="ground-fog fog-three" aria-hidden="true" />
          <div className="ground-fog fog-four" aria-hidden="true" />
          <p className="grounds-instruction"><span aria-hidden="true">✦</span> Select a grave to remember it. Select an empty plot to bury a project.</p>
          {isLoading && (
            <div className="cemetery-status" role="status">
              <span className="status-spinner" aria-hidden="true" />
              Reading the headstones…
            </div>
          )}
          {loadError && (
            <div className="cemetery-status cemetery-error" role="alert">
              <span>{loadError}</span>
              <button type="button" onClick={() => void loadSharedGraves()}>Try again</button>
            </div>
          )}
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
                    <button className="empty-marker" disabled={!cemeteryReady} type="button" onClick={() => setSelectedPlot(plot.id)} aria-label={`Choose empty burial plot ${plot.id}`}>
                      <span>+</span>
                      {cemeteryReady ? 'Empty plot' : 'Unavailable'}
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
            <p>A shared resting place for abandoned projects.</p>
            <a href="#top">Back to the living ↑</a>
          </footer>
          <div className="cemetery-foreground" aria-hidden="true">
            <span className="foreground-grass foreground-grass-left" />
            <span className="foreground-grass foreground-grass-right" />
            <span className="foreground-stone foreground-stone-one" />
            <span className="foreground-stone foreground-stone-two" />
            <span className="foreground-branch" />
          </div>
        </div>
      </section>

      <p className="sr-only" aria-live="polite">{announcement}</p>

      {selectedGrave && <GraveDetails grave={selectedGrave} onClose={() => setSelectedGrave(null)} />}
      {selectedPlot && <BurialDialog plotId={selectedPlot} onClose={() => setSelectedPlot(null)} onBury={handleBury} />}
    </main>
  );
}

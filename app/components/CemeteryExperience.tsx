'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { PLOTS } from '../data';
import { fetchGraves, insertGrave, PlotAlreadyTakenError } from '../lib/graves';
import type { BurialFormData, Grave } from '../types';
import { BurialDialog } from './BurialDialog';
import {
  CEMETERY_HOTSPOTS,
  CemeteryAtmosphere,
  CemeteryScene,
  CemeteryViewport,
  GraveHotspot,
  PathNavigation,
} from './CemeteryScenery';
import { GraveDetails } from './GraveDetails';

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
    const loadTimer = window.setTimeout(() => void loadSharedGraves(), 0);
    return () => window.clearTimeout(loadTimer);
  }, [loadSharedGraves]);

  const graveByPlot = useMemo(() => new Map(graves.map((grave) => [grave.plotId, grave])), [graves]);
  const hotspotByPlot = useMemo(() => new Map(CEMETERY_HOTSPOTS.map((hotspot) => [hotspot.plotId, hotspot])), []);
  const selectedHotspot = selectedGrave ? hotspotByPlot.get(selectedGrave.plotId) : undefined;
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
    <main className="site-shell immersive-site">
      <section className="cemetery" id="cemetery" aria-label="Project cemetery">
        <CemeteryViewport onBackgroundClick={() => selectedGrave && setSelectedGrave(null)}>
          <CemeteryScene />
          <div className="hotspot-layer">
            {PLOTS.map((plot) => {
              const grave = graveByPlot.get(plot.id);
              const hotspot = hotspotByPlot.get(plot.id);
              if (!hotspot) return null;
              return <GraveHotspot key={plot.id} grave={grave} hotspot={hotspot} disabled={!cemeteryReady} selected={selectedGrave?.plotId === plot.id} onSelectGrave={setSelectedGrave} onSelectPlot={setSelectedPlot} />;
            })}
          </div>
          {selectedGrave && selectedHotspot && <GraveDetails key={selectedGrave.id} grave={selectedGrave} hotspot={selectedHotspot} onClose={() => setSelectedGrave(null)} />}
        </CemeteryViewport>
        <CemeteryAtmosphere />
        <header className="scene-header">
          <a className="scene-brand" href="#cemetery">Project Graveyard</a>
          <button className="scene-menu" disabled type="button" aria-label="Menu is not available yet"><span /><span /><span /></button>
        </header>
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
        <PathNavigation />
      </section>

      <p className="sr-only" aria-live="polite">{announcement}</p>

      {selectedPlot && <BurialDialog plotId={selectedPlot} onClose={() => setSelectedPlot(null)} onBury={handleBury} />}
    </main>
  );
}

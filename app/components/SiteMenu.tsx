'use client';

import { useEffect, useState } from 'react';

interface SiteMenuProps {
  onExplore: () => void;
  onBury: () => void;
  className?: string;
}

export function SiteMenu({ onExplore, onBury, className = '' }: SiteMenuProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen && !aboutOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setAboutOpen(false);
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [aboutOpen, menuOpen]);

  const choose = (action: () => void) => {
    setMenuOpen(false);
    action();
  };

  return (
    <div className={`site-menu-wrap ${className}`.trim()}>
      <button className="scene-menu" type="button" aria-label="Open Project Graveyard menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
        <span /><span /><span />
      </button>
      {menuOpen && (
        <nav className="site-menu-popover" aria-label="Project Graveyard">
          <button type="button" onClick={() => choose(onExplore)}>Explore the cemetery</button>
          <button type="button" onClick={() => choose(onBury)}>Bury a project</button>
          <button type="button" onClick={() => { setMenuOpen(false); setAboutOpen(true); }}>About Project Graveyard</button>
        </nav>
      )}
      {aboutOpen && (
        <div className="about-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setAboutOpen(false)}>
          <section className="about-panel" role="dialog" aria-modal="true" aria-labelledby="about-project-graveyard-title">
            <button className="close-button" type="button" onClick={() => setAboutOpen(false)} aria-label="Close About Project Graveyard">×</button>
            <p className="panel-kicker">About Project Graveyard</p>
            <h2 id="about-project-graveyard-title">Not every project makes it to production.</h2>
            <p>Project Graveyard is a resting place for abandoned side projects, unfinished experiments and ideas that never quite made it.</p>
            <p>Walk through the cemetery, discover what others built, read how their projects lived and died — or bury one of your own.</p>
            <p>Every grave belongs to a real submitted project.<br />Every visible gravestone is a place you can visit.</p>
            <p className="about-signoff">Rest in code.</p>
          </section>
        </div>
      )}
    </div>
  );
}

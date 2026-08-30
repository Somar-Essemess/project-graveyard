'use client';

import { useEffect, useState, type CSSProperties, type MouseEvent } from 'react';
import type { Grave } from '../types';
import type { CemeteryPlot } from '../cemetery-config';

interface GraveDetailsProps {
  grave: Grave;
  hotspot: CemeteryPlot;
  locationLabel: string;
  onClose: () => void;
}

function formatBurialDate(date: string) {
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(date));
}

function repositoryPlatformLabel(repositoryUrl: string) {
  try {
    const hostname = new URL(repositoryUrl).hostname.toLowerCase().replace(/^www\./, '');
    if (hostname === 'github.com') return 'GitHub';
    if (hostname === 'gitlab.com') return 'GitLab';
    if (hostname === 'bitbucket.org') return 'Bitbucket';
  } catch {
    // Stored URLs are validated, but a generic label keeps legacy data safe.
  }
  return 'Repository';
}

type DetailsStyle = CSSProperties & {
  '--details-x': string;
  '--details-y': string;
};

function storyExcerpt(story: string) {
  if (story.length <= 150) return story;
  return `${story.slice(0, 147).trimEnd()}…`;
}

export function GraveDetails({ grave, hotspot, locationLabel, onClose }: GraveDetailsProps) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const detailsX = hotspot.x < 50
    ? Math.min(hotspot.x + hotspot.width / 2 + 4, 58)
    : Math.max(hotspot.x - hotspot.width / 2 - 37, 5);
  const detailsY = Math.max(27, Math.min(hotspot.y - 12, 55));
  const style: DetailsStyle = { '--details-x': `${detailsX}%`, '--details-y': `${detailsY}%` };
  const stopSceneClose = (event: MouseEvent<HTMLElement>) => event.stopPropagation();

  return (
    <article className={`grave-mist-details${expanded ? ' expanded' : ''}`} style={style} onClick={stopSceneClose} aria-live="polite" aria-labelledby="grave-title">
      <button className="mist-close" type="button" onClick={onClose} aria-label="Close grave details">×</button>
      <p className="grave-detail-label">{locationLabel}</p>
      <h2 id="grave-title">{grave.projectName}</h2>
      <p className="grave-detail-line"><strong>Cause of death:</strong> {grave.cause}</p>
      <p className="grave-excerpt"><strong>Short excerpt:</strong> {storyExcerpt(grave.story)}</p>

      {!expanded ? (
        <button className="story-toggle" type="button" onClick={() => setExpanded(true)}>→ Read full story</button>
      ) : (
        <div className="full-story">
          <p><strong>Born:</strong> {grave.born}</p>
          <p>{grave.story}</p>
          <p><strong>Repository:</strong>{' '}
            {grave.repositoryUrl ? (
              <a href={grave.repositoryUrl} target="_blank" rel="noreferrer">Visit on {repositoryPlatformLabel(grave.repositoryUrl)} ↗</a>
            ) : 'Never made it to a repository.'}
          </p>
          <p><strong>Buried:</strong> {formatBurialDate(grave.burialDate)}</p>
          <button className="story-toggle" type="button" onClick={() => setExpanded(false)}>← Show less</button>
        </div>
      )}
    </article>
  );
}

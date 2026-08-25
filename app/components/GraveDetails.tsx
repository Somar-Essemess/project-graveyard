'use client';

import { useEffect } from 'react';
import type { Grave } from '../types';

interface GraveDetailsProps {
  grave: Grave;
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

export function GraveDetails({ grave, onClose }: GraveDetailsProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', handleKeyDown);
    document.body.classList.add('modal-open');
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('modal-open');
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="detail-panel" role="dialog" aria-modal="true" aria-labelledby="grave-title">
        <button className="close-button" type="button" onClick={onClose} aria-label="Close grave details">×</button>
        <div className={`detail-stone-symbol ${grave.design}`} aria-hidden="true">RIP</div>
        <p className="panel-kicker">Here lies</p>
        <h2 id="grave-title">{grave.projectName}</h2>
        <p className="death-certificate">Cause of death · <strong>{grave.cause}</strong></p>

        <dl className="grave-facts">
          <div>
            <dt>Repository</dt>
            <dd>
              {grave.repositoryUrl ? (
                <a href={grave.repositoryUrl} target="_blank" rel="noreferrer">
                  Visit on {repositoryPlatformLabel(grave.repositoryUrl)} <span aria-hidden="true">↗</span>
                </a>
              ) : (
                'Never made it to a repository.'
              )}
            </dd>
          </div>
          <div>
            <dt>Born</dt>
            <dd>{grave.born}</dd>
          </div>
          <div>
            <dt>Life story</dt>
            <dd>{grave.story}</dd>
          </div>
          <div>
            <dt>Buried</dt>
            <dd>{formatBurialDate(grave.burialDate)}</dd>
          </div>
        </dl>
        <p className="panel-epitaph">“{grave.epitaph ?? 'Gone from production, not from our hearts.'}”</p>
      </aside>
    </div>
  );
}

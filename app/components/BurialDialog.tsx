'use client';

import { type FormEvent, useEffect, useState } from 'react';
import { CAUSES, DESIGNS, validateBurialForm } from '../data';
import type { BurialFormData, GraveDesign } from '../types';
import { Gravestone } from './Gravestone';

interface BurialDialogProps {
  plotId: string;
  onClose: () => void;
  onBury: (form: BurialFormData) => Promise<void>;
}

const EMPTY_FORM: BurialFormData = {
  projectName: '',
  repoUrl: '',
  born: '',
  story: '',
  cause: 'Scope creep',
  customCause: '',
  design: 'rounded',
};

export function BurialDialog({ plotId, onClose, onBury }: BurialDialogProps) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', handleKeyDown);
    document.body.classList.add('modal-open');
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('modal-open');
    };
  }, [onClose]);

  const setField = <K extends keyof BurialFormData>(field: K, value: BurialFormData[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validateBurialForm(form);
    if (validationError) {
      setSubmitError(validationError);
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);
    try {
      await onBury(form);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'The project could not be buried. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop burial-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="burial-panel" role="dialog" aria-modal="true" aria-labelledby="burial-title">
        <button className="close-button" type="button" onClick={onClose} aria-label="Close burial form">×</button>
        <div className="burial-heading">
          <p className="panel-kicker">Plot {plotId.replace('old-yard-', '#')}</p>
          <h2 id="burial-title">Bury a project</h2>
          <p>Give that abandoned repo the send-off it deserves.</p>
        </div>

        <form onSubmit={handleSubmit} aria-busy={isSubmitting}>
          <div className="form-grid">
            <label>
              <span>Project name</span>
              <input autoFocus required disabled={isSubmitting} maxLength={80} value={form.projectName} onChange={(event) => setField('projectName', event.target.value)} placeholder="e.g. Async Breakfast" />
            </label>
            <label>
              <span>GitHub repository URL</span>
              <input required disabled={isSubmitting} type="url" pattern="https://github\.com/[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9._-]+/?" title="Enter a GitHub repository URL, like https://github.com/user/repo" value={form.repoUrl} onChange={(event) => setField('repoUrl', event.target.value)} placeholder="https://github.com/you/repo" />
            </label>
          </div>

          <label>
            <span>Where was the idea born?</span>
            <input required disabled={isSubmitting} maxLength={140} value={form.born} onChange={(event) => setField('born', event.target.value)} placeholder="A late-night group chat, naturally" />
          </label>

          <label>
            <span>Short project life story</span>
            <textarea required disabled={isSubmitting} maxLength={500} rows={4} value={form.story} onChange={(event) => setField('story', event.target.value)} placeholder="Tell us how it lived, and why it never quite made it..." />
            <small className="character-count">{form.story.length} / 500</small>
          </label>

          <div className="form-grid death-fields">
            <label>
              <span>Cause of death</span>
              <select disabled={isSubmitting} value={form.cause} onChange={(event) => setField('cause', event.target.value)}>
                {CAUSES.map((cause) => <option key={cause}>{cause}</option>)}
              </select>
            </label>
            {form.cause === 'Other' && (
              <label>
                <span>Custom cause</span>
                <input required disabled={isSubmitting} maxLength={60} value={form.customCause} onChange={(event) => setField('customCause', event.target.value)} placeholder="A very specific tragedy" />
                <small className="character-count">{form.customCause.length} / 60</small>
              </label>
            )}
          </div>

          <fieldset className="design-picker">
            <legend>Choose a gravestone</legend>
            <div className="design-options">
              {DESIGNS.map((design) => (
                <button
                  className={form.design === design.id ? 'selected' : ''}
                  key={design.id}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setField('design', design.id as GraveDesign)}
                  aria-pressed={form.design === design.id}
                >
                  <Gravestone design={design.id} preview />
                  <span>{design.label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          {submitError && <p className="form-error" role="alert">{submitError}</p>}

          <div className="form-actions">
            <button className="secondary-button" disabled={isSubmitting} type="button" onClick={onClose}>Not ready to let go</button>
            <button className="bury-button" disabled={isSubmitting} type="submit">
              {isSubmitting ? 'Claiming plot…' : 'Lay project to rest'} <span aria-hidden="true">⚰</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

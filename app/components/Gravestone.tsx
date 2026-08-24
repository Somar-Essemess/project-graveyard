import type { Grave, GraveDesign } from '../types';

interface GravestoneProps {
  grave?: Grave;
  design?: GraveDesign;
  preview?: boolean;
  onClick?: () => void;
}

export function Gravestone({ grave, design = 'rounded', preview = false, onClick }: GravestoneProps) {
  const className = `headstone ${design}${preview ? ' design-preview' : ''}`;

  if (preview) {
    return <span aria-hidden="true" className={className}><span className="preview-rip">RIP</span></span>;
  }

  if (!grave) return null;

  return (
    <button className={className} type="button" onClick={onClick} aria-label={`Visit ${grave.projectName}`}>
      <span className="rip">R.I.P.</span>
      <strong>{grave.projectName}</strong>
      <small>{grave.epitaph ?? grave.cause}</small>
    </button>
  );
}

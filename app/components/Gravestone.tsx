import type { GraveDesign } from '../types';

interface GravestoneProps {
  design?: GraveDesign;
  preview?: boolean;
}

export function Gravestone({ design = 'rounded', preview = false }: GravestoneProps) {
  const className = `headstone ${design}${preview ? ' design-preview' : ''}`;

  if (preview) {
    return <span aria-hidden="true" className={className}><span className="preview-rip">RIP</span></span>;
  }

  return null;
}

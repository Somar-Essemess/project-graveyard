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
      <svg className="stone-weathering" viewBox="0 0 145 178" preserveAspectRatio="none" aria-hidden="true">
        <path d="M19 37h8l-3 8 5 5-5 10" fill="none" stroke="#464a42" strokeLinecap="round" strokeWidth="1.3" />
        <path d="M113 73l-6 9 4 4-5 7" fill="none" stroke="#52534a" strokeLinecap="round" strokeWidth="1.1" />
        <path d="M8 146q8-7 15-4t10 2l4 7H8Zm96 13q6-9 15-5t18-4v13h-33Z" fill="#285238" opacity=".9" />
        <path d="M17 120h111" stroke="#bbb8a5" strokeWidth="1" opacity=".24" />
      </svg>
      <span className="rip">R.I.P.</span>
      <strong>{grave.projectName}</strong>
      <small>{grave.epitaph ?? grave.cause}</small>
    </button>
  );
}

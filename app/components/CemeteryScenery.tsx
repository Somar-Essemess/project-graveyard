import Image from 'next/image';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type WheelEvent,
} from 'react';
import type { Grave } from '../types';

const SCENE_ASPECT_RATIO = 1.828;
const MIN_ZOOM = 1;
const MAX_ZOOM = 2.3;
const DRAG_THRESHOLD = 5;

interface SceneView {
  scale: number;
  x: number;
  y: number;
}

type SceneStyle = CSSProperties & {
  '--scene-inverse-scale': string;
  '--scene-scale': string;
  '--scene-pan-x': string;
  '--scene-pan-y': string;
};

export interface CemeteryHotspot {
  plotId: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

// Coordinates are relative to the approved 1408 × 768 cemetery composition.
export const CEMETERY_HOTSPOTS: CemeteryHotspot[] = [
  { plotId: 'old-yard-01', x: 9, y: 48, width: 10, height: 36 },
  { plotId: 'old-yard-02', x: 27, y: 49, width: 9, height: 30 },
  { plotId: 'old-yard-03', x: 20, y: 70, width: 20, height: 21 },
  { plotId: 'old-yard-04', x: 34, y: 50, width: 7, height: 27 },
  { plotId: 'old-yard-05', x: 40, y: 49, width: 5, height: 22 },
  { plotId: 'old-yard-06', x: 45, y: 52, width: 5, height: 22 },
  { plotId: 'old-yard-07', x: 57, y: 47, width: 7, height: 25 },
  { plotId: 'old-yard-08', x: 63, y: 41, width: 5, height: 19 },
  { plotId: 'old-yard-09', x: 67, y: 53, width: 4.5, height: 23 },
  { plotId: 'old-yard-10', x: 72, y: 48, width: 8, height: 28 },
  { plotId: 'old-yard-11', x: 83, y: 46, width: 10, height: 33 },
  { plotId: 'old-yard-12', x: 94, y: 45, width: 11, height: 38 },
];

type HotspotStyle = CSSProperties & {
  '--hotspot-x': string;
  '--hotspot-y': string;
  '--hotspot-width': string;
  '--hotspot-height': string;
};

interface GraveHotspotProps {
  grave?: Grave;
  hotspot: CemeteryHotspot;
  disabled: boolean;
  selected: boolean;
  onSelectGrave: (grave: Grave) => void;
  onSelectPlot: (plotId: string) => void;
}

export function GraveHotspot({ grave, hotspot, disabled, selected, onSelectGrave, onSelectPlot }: GraveHotspotProps) {
  const style: HotspotStyle = {
    '--hotspot-x': `${hotspot.x}%`,
    '--hotspot-y': `${hotspot.y}%`,
    '--hotspot-width': `${hotspot.width}%`,
    '--hotspot-height': `${hotspot.height}%`,
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (grave) onSelectGrave(grave);
    else onSelectPlot(hotspot.plotId);
  };

  return (
    <button
      className={`grave-hotspot ${grave ? 'occupied' : 'available'}${selected ? ' selected' : ''}`}
      disabled={!grave && disabled}
      style={style}
      type="button"
      onClick={handleClick}
      aria-label={grave ? `Visit ${grave.projectName}` : `Choose empty burial plot ${hotspot.plotId}`}
    >
      <span className="hotspot-haze" aria-hidden="true" />
      <span className="hotspot-marker" aria-hidden="true">{grave ? '✦' : '+'}</span>
      <span className="hotspot-label">{grave?.projectName ?? (disabled ? 'Unavailable' : 'Available plot')}</span>
    </button>
  );
}

export function CemeteryScene() {
  return (
    <div className="scene-image-frame" aria-hidden="true">
      <Image className="scene-image" src="/cemetery-bg-clean.png" alt="" fill priority sizes="100vw" />
    </div>
  );
}

export function CemeteryAtmosphere() {
  return (
    <>
      <div className="scene-top-mask" aria-hidden="true" />
      <div className="scene-bottom-mask" aria-hidden="true" />
      <div className="scene-mist" aria-hidden="true"><span /><span /></div>
    </>
  );
}

interface CemeteryViewportProps {
  children: ReactNode;
  onBackgroundClick: () => void;
}

function getCoveredSceneSize(viewportWidth: number, viewportHeight: number) {
  if (viewportWidth / viewportHeight >= SCENE_ASPECT_RATIO) {
    return { width: viewportWidth, height: viewportWidth / SCENE_ASPECT_RATIO };
  }

  return { width: viewportHeight * SCENE_ASPECT_RATIO, height: viewportHeight };
}

export function CemeteryViewport({ children, onBackgroundClick }: CemeteryViewportProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ pointerId: -1, startX: 0, startY: 0, viewX: 0, viewY: 0 });
  const suppressNextClickRef = useRef(false);
  const [view, setView] = useState<SceneView>({ scale: MIN_ZOOM, x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const clampView = useCallback((next: SceneView): SceneView => {
    const viewport = viewportRef.current;
    if (!viewport) return next;

    const { width: viewportWidth, height: viewportHeight } = viewport.getBoundingClientRect();
    const scene = getCoveredSceneSize(viewportWidth, viewportHeight);
    const scale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next.scale));
    const maxX = Math.max(0, (scene.width * scale - viewportWidth) / 2);
    const maxY = Math.max(0, (scene.height * scale - viewportHeight) / 2);

    return {
      scale,
      x: Math.min(maxX, Math.max(-maxX, next.x)),
      y: Math.min(maxY, Math.max(-maxY, next.y)),
    };
  }, []);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const observer = new ResizeObserver(() => setView((current) => clampView(current)));
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [clampView]);

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const viewport = viewportRef.current;
    if (!viewport) return;

    const rect = viewport.getBoundingClientRect();
    const pointerX = event.clientX - rect.left - rect.width / 2;
    const pointerY = event.clientY - rect.top - rect.height / 2;
    const normalizedDelta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    const restrainedDelta = Math.min(120, Math.max(-120, normalizedDelta));

    setView((current) => {
      const scale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current.scale * Math.exp(-restrainedDelta * 0.0016)));
      const sceneX = (pointerX - current.x) / current.scale;
      const sceneY = (pointerY - current.y) / current.scale;

      return clampView({
        scale,
        x: pointerX - sceneX * scale,
        y: pointerY - sceneY * scale,
      });
    });
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (
      (event.pointerType === 'mouse' && event.button !== 0)
      || target.closest('button, a, input, textarea, select, [role="dialog"], .grave-mist-details')
    ) return;

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      viewX: view.x,
      viewY: view.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (!isDragging && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD) return;

    event.preventDefault();
    suppressNextClickRef.current = true;
    setIsDragging(true);
    setView((current) => clampView({ ...current, x: drag.viewX + deltaX, y: drag.viewY + deltaY }));
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current.pointerId = -1;
    setIsDragging(false);
    window.setTimeout(() => {
      suppressNextClickRef.current = false;
    }, 0);
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }

    const target = event.target as HTMLElement;
    if (!target.closest('button, a, input, textarea, select, [role="dialog"], .grave-mist-details')) {
      onBackgroundClick();
    }
  };

  const style: SceneStyle = {
    '--scene-inverse-scale': (1 / view.scale).toFixed(4),
    '--scene-scale': view.scale.toFixed(4),
    '--scene-pan-x': `${view.x.toFixed(2)}px`,
    '--scene-pan-y': `${view.y.toFixed(2)}px`,
  };

  return (
    <div
      className={`cemetery-viewport${isDragging ? ' is-dragging' : ''}`}
      data-pan-x={view.x.toFixed(2)}
      data-pan-y={view.y.toFixed(2)}
      data-zoom={view.scale.toFixed(4)}
      onClick={handleClick}
      onPointerCancel={endDrag}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onWheel={handleWheel}
      ref={viewportRef}
    >
      <div className="cemetery-spatial-scene" style={style}>
        {children}
      </div>
    </div>
  );
}

export function PathNavigation() {
  return (
    <nav className="path-navigation" aria-label="Cemetery path navigation">
      <button className="path-back" disabled type="button" aria-label="No previous cemetery scene">
        <span aria-hidden="true">‹</span>
      </button>
      <button className="path-forward" disabled type="button" aria-label="No additional cemetery scene yet">
        Continue along path <span aria-hidden="true">→</span>
      </button>
    </nav>
  );
}

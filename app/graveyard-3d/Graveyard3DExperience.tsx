'use client';

/* eslint-disable react-hooks/immutability -- React Three Fiber cameras are intentionally updated imperatively per frame. */

import { Html, Line, RoundedBox, Text } from '@react-three/drei';
import { Canvas, type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { CEMETERY_AREA, CEMETERY_PLOTS, getPlotLocationLabel } from '../cemetery-config';
import { BurialDialog } from '../components/BurialDialog';
import { GraveDetails } from '../components/GraveDetails';
import { SiteMenu } from '../components/SiteMenu';
import { fetchGraves, insertGrave } from '../lib/graves';
import type { BurialFormData, Grave } from '../types';
import styles from './graveyard-3d.module.css';

interface PrototypePlot {
  position: [number, number, number];
  rotationY: number;
  scale: number;
  variant: number;
}

const PROTOTYPE_PLOTS: PrototypePlot[] = [
  { position: [-3.8, 0, 3.5], rotationY: 0.11, scale: 1.05, variant: 0 },
  { position: [5.25, 0, -4.2], rotationY: -0.18, scale: 0.94, variant: 1 },
  { position: [7.25, 0, -13.9], rotationY: -0.24, scale: 0.86, variant: 2 },
  { position: [4.3, 0, -22], rotationY: -0.1, scale: 0.88, variant: 3 },
  { position: [-4.2, 0, -31.5], rotationY: 0.09, scale: 0.82, variant: 0 },
  { position: [4.1, 0, -41], rotationY: -0.12, scale: 0.76, variant: 1 },
  { position: [-6.1, 0, 0.2], rotationY: 0.28, scale: 0.9, variant: 3 },
  { position: [-7.0, 0, -7.2], rotationY: -0.2, scale: 0.82, variant: 0 },
  { position: [-5.9, 0, -14.4], rotationY: 0.2, scale: 0.78, variant: 1 },
  { position: [5.8, 0, -17.8], rotationY: -0.26, scale: 0.78, variant: 2 },
  { position: [7.0, 0, -25.1], rotationY: 0.18, scale: 0.72, variant: 0 },
  { position: [6.0, 0, -32.8], rotationY: -0.2, scale: 0.67, variant: 3 },
  { position: [-5.8, 0, -35.2], rotationY: 0.25, scale: 0.67, variant: 2 },
  { position: [-7.0, 0, -42.1], rotationY: -0.16, scale: 0.61, variant: 1 },
  { position: [-5.4, 0, -49.1], rotationY: 0.2, scale: 0.56, variant: 0 },
  { position: [2.85, 0, -10.2], rotationY: -0.12, scale: 0.84, variant: 3 },
  { position: [-2.9, 0, -26.2], rotationY: 0.15, scale: 0.74, variant: 1 },
  { position: [2.75, 0, -47.4], rotationY: -0.1, scale: 0.58, variant: 2 },
];

const PATH_POINTS = [
  new THREE.Vector3(0, 0.012, 8.5),
  new THREE.Vector3(-0.7, 0.012, 5),
  new THREE.Vector3(0.8, 0.012, -5),
  new THREE.Vector3(-0.9, 0.012, -16),
  new THREE.Vector3(0.7, 0.012, -28),
  new THREE.Vector3(-0.35, 0.012, -40),
  new THREE.Vector3(0, 0.012, -54),
];

const SIDE_PATHS = [
  [
    new THREE.Vector3(-0.25, 0.01, 1.8),
    new THREE.Vector3(-3.4, 0.01, -2.4),
    new THREE.Vector3(-6.15, 0.01, -7.5),
    new THREE.Vector3(-5.0, 0.01, -12.5),
    new THREE.Vector3(-0.75, 0.01, -16.2),
  ],
  [
    new THREE.Vector3(-0.7, 0.01, -17.4),
    new THREE.Vector3(3.8, 0.01, -20.5),
    new THREE.Vector3(6.0, 0.01, -25.5),
    new THREE.Vector3(4.7, 0.01, -31.1),
    new THREE.Vector3(0.35, 0.01, -35.6),
  ],
  [
    new THREE.Vector3(0.2, 0.01, -35.8),
    new THREE.Vector3(-3.8, 0.01, -38.8),
    new THREE.Vector3(-6.0, 0.01, -43.2),
    new THREE.Vector3(-4.7, 0.01, -48.2),
    new THREE.Vector3(-0.1, 0.01, -52.8),
  ],
];

function stopPointer(event: ThreeEvent<MouseEvent>) {
  event.stopPropagation();
}

interface MovementInput {
  x: number;
  y: number;
}

function CameraMovement({ mobileInput }: { mobileInput: MutableRefObject<MovementInput> }) {
  const { camera, gl } = useThree();
  const keys = useRef(new Set<string>());
  const yaw = useRef(0);
  const pitch = useRef(-0.04);
  const dragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const forward = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);
  const movement = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    camera.position.set(0, 1.72, 12);
    camera.rotation.order = 'YXZ';

    const canvas = gl.domElement;
    const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!movementKeys.has(event.code)) return;
      if ((event.target as HTMLElement | null)?.closest('input, textarea, select, button')) return;
      event.preventDefault();
      keys.current.add(event.code);
    };
    const handleKeyUp = (event: KeyboardEvent) => keys.current.delete(event.code);
    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      dragging.current = true;
      lastPointer.current = { x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    };
    const handlePointerMove = (event: PointerEvent) => {
      if (!dragging.current) return;
      const deltaX = event.clientX - lastPointer.current.x;
      const deltaY = event.clientY - lastPointer.current.y;
      if (Math.abs(deltaX) + Math.abs(deltaY) > 1) {
        yaw.current += deltaX * 0.0032;
        pitch.current = THREE.MathUtils.clamp(pitch.current - deltaY * 0.0022, -0.35, 0.22);
      }
      lastPointer.current = { x: event.clientX, y: event.clientY };
    };
    const handlePointerUp = (event: PointerEvent) => {
      dragging.current = false;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    const handleBlur = () => {
      keys.current.clear();
      dragging.current = false;
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerUp);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [camera, gl]);

  useFrame((_, delta) => {
    const pressed = keys.current;
    const frameDelta = Math.min(delta, 0.05);

    if (pressed.has('KeyD') || pressed.has('ArrowRight')) yaw.current -= frameDelta * 1.45;
    if (pressed.has('KeyA') || pressed.has('ArrowLeft')) yaw.current += frameDelta * 1.45;

    forward.set(-Math.sin(yaw.current), 0, -Math.cos(yaw.current));
    right.set(Math.cos(yaw.current), 0, Math.sin(yaw.current));
    movement.set(0, 0, 0);

    if (pressed.has('KeyW') || pressed.has('ArrowUp')) movement.add(forward);
    if (pressed.has('KeyS') || pressed.has('ArrowDown')) movement.sub(forward);
    movement.addScaledVector(forward, mobileInput.current.y);
    movement.addScaledVector(right, mobileInput.current.x);

    if (movement.lengthSq() > 0) {
      movement.normalize().multiplyScalar(frameDelta * 5.6);
      camera.position.add(movement);
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -10.5, 10.5);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -53, 14);
    }

    camera.position.y = 1.72;
    camera.rotation.set(pitch.current, yaw.current, 0, 'YXZ');

  });

  return null;
}

function MobileJoystick({ input }: { input: MutableRefObject<MovementInput> }) {
  const base = useRef<HTMLDivElement>(null);
  const activePointer = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const updateInput = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const bounds = base.current?.getBoundingClientRect();
    if (!bounds) return;
    const radius = bounds.width * 0.32;
    const dx = event.clientX - (bounds.left + bounds.width / 2);
    const dy = event.clientY - (bounds.top + bounds.height / 2);
    const distance = Math.hypot(dx, dy);
    const scale = distance > radius ? radius / distance : 1;
    const x = dx * scale;
    const y = dy * scale;
    setKnob({ x, y });
    input.current = { x: x / radius, y: -y / radius };
  }, [input]);

  const release = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointer.current !== event.pointerId) return;
    activePointer.current = null;
    input.current = { x: 0, y: 0 };
    setKnob({ x: 0, y: 0 });
    event.currentTarget.releasePointerCapture(event.pointerId);
  }, [input]);

  return (
    <div
      ref={base}
      className={styles.mobileJoystick}
      role="group"
      aria-label="Movement control"
      onPointerDown={(event) => {
        event.preventDefault();
        activePointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        updateInput(event);
      }}
      onPointerMove={(event) => {
        if (activePointer.current === event.pointerId) updateInput(event);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <span className={styles.joystickDirection} aria-hidden="true">↑</span>
      <span
        className={styles.joystickKnob}
        style={{ transform: `translate3d(${knob.x}px, ${knob.y}px, 0)` }}
        aria-hidden="true"
      />
      <span className={styles.srOnly}>Drag in any direction to walk</span>
    </div>
  );
}

function StonePath({ points = PATH_POINTS, sidePath = false }: { points?: THREE.Vector3[]; sidePath?: boolean }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points), [points]);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const stones = useMemo(() => {
    const result: Array<{
      position: THREE.Vector3;
      rotationY: number;
      scale: [number, number, number];
      color: THREE.Color;
    }> = [];

    const rowCount = sidePath ? 34 : 58;
    const columnStart = sidePath ? -1 : -2;
    const columnEnd = sidePath ? 1 : 2;
    for (let row = 0; row < rowCount; row += 1) {
      const t = row / (rowCount - 1);
      const center = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      for (let column = columnStart; column <= columnEnd; column += 1) {
        if ((row * 7 + column * 3) % (sidePath ? 8 : 17) === 0) continue;
        const jitter = Math.sin(row * 8.17 + column * 3.9);
        const position = center.clone()
          .addScaledVector(side, column * (sidePath ? 0.46 : 0.54) + jitter * 0.11)
          .addScaledVector(tangent, Math.cos(row * 4.1 + column) * 0.1);
        position.y = 0.015 + ((row + column + 8) % 3) * 0.012;
        result.push({
          position,
          rotationY: Math.atan2(tangent.x, tangent.z) + jitter * 0.12,
          scale: [
            (sidePath ? 0.34 : 0.43) + ((row + column + 9) % 4) * 0.04,
            0.06 + (row % 3) * 0.014,
            (sidePath ? 0.29 : 0.34) + ((row * 2 + column + 8) % 3) * 0.045,
          ],
          color: new THREE.Color(sidePath
            ? ((row + column) % 3 === 0 ? '#4e5c4d' : '#596158')
            : ((row + column) % 4 === 0 ? '#747a73' : (row % 3 === 0 ? '#626963' : '#69706a'))),
        });
      }
    }
    return result;
  }, [curve, sidePath]);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    const transform = new THREE.Object3D();
    stones.forEach((stone, index) => {
      transform.position.copy(stone.position);
      transform.rotation.set(0, stone.rotationY, 0);
      transform.scale.set(...stone.scale);
      transform.updateMatrix();
      mesh.current?.setMatrixAt(index, transform.matrix);
      mesh.current?.setColorAt(index, stone.color);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [stones]);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, stones.length]} receiveShadow>
      <cylinderGeometry args={[1, 1.05, 1, 7]} />
      <meshStandardMaterial
        vertexColors
        color="#ffffff"
        roughness={0.99}
        emissive={sidePath ? '#253026' : '#303731'}
        emissiveIntensity={sidePath ? 0.26 : 0.42}
      />
    </instancedMesh>
  );
}

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 2.25, 0]} rotation={[0.03, 0, -0.06]} castShadow>
        <cylinderGeometry args={[0.28, 0.58, 4.5, 9]} />
        <meshStandardMaterial color="#252018" roughness={1} />
      </mesh>
      <mesh position={[0.69, 3.32, 0.05]} rotation={[0.08, 0.22, -0.9]} castShadow>
        <cylinderGeometry args={[0.1, 0.22, 2.65, 8]} />
        <meshStandardMaterial color="#221d17" roughness={1} />
      </mesh>
      <mesh position={[-0.66, 3.55, -0.08]} rotation={[0.18, -0.18, 0.82]} castShadow>
        <cylinderGeometry args={[0.09, 0.2, 2.4, 8]} />
        <meshStandardMaterial color="#211c16" roughness={1} />
      </mesh>
      <mesh position={[-0.72, 4.18, 0]} scale={[1.25, 0.82, 1]} castShadow>
        <icosahedronGeometry args={[1.42, 2]} />
        <meshStandardMaterial color="#173024" roughness={1} />
      </mesh>
      <mesh position={[0.86, 4.48, -0.18]} scale={[1.2, 0.86, 1.05]} castShadow>
        <icosahedronGeometry args={[1.5, 2]} />
        <meshStandardMaterial color="#11271e" roughness={1} />
      </mesh>
      <mesh position={[0.02, 5.25, 0.13]} scale={[1.15, 0.84, 1]} castShadow>
        <icosahedronGeometry args={[1.35, 2]} />
        <meshStandardMaterial color="#1b3527" roughness={1} />
      </mesh>
      <mesh position={[-0.34, 0.12, 0.08]} rotation={[0, -0.4, -0.04]}>
        <capsuleGeometry args={[0.11, 1.2, 3, 6]} />
        <meshStandardMaterial color="#242017" roughness={1} />
      </mesh>
    </group>
  );
}

function NightSky() {
  const starGeometry = useMemo(() => {
    const positions: number[] = [];
    for (let index = 0; index < 72; index += 1) {
      const angle = index * 2.399;
      const radius = 24 + (index % 9) * 2.7;
      positions.push(
        Math.cos(angle) * radius,
        8 + ((index * 17) % 18),
        -18 - Math.abs(Math.sin(angle)) * 42,
      );
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  }, []);

  useEffect(() => () => starGeometry.dispose(), [starGeometry]);

  return (
    <group>
      <points geometry={starGeometry}>
        <pointsMaterial color="#a8b8c1" size={0.12} transparent opacity={0.46} sizeAttenuation />
      </points>
      <mesh position={[15, 18, -50]}>
        <sphereGeometry args={[3.4, 24, 24]} />
        <meshBasicMaterial color="#bdc9cb" transparent opacity={0.82} />
      </mesh>
      <mesh position={[15, 18, -50.4]} scale={1.32}>
        <sphereGeometry args={[3.4, 20, 20]} />
        <meshBasicMaterial color="#91abb8" transparent opacity={0.09} depthWrite={false} />
      </mesh>
      <pointLight position={[13, 16, -43]} color="#9ab3c5" intensity={22} distance={42} decay={2} />
    </group>
  );
}

function IronFence() {
  const sidePosts = Array.from({ length: 19 }, (_, index) => 13 - index * 4);

  return (
    <group>
      {[-10.8, 10.8].map((x) => (
        <group key={x}>
          {sidePosts.map((z) => (
            <group key={z} position={[x, 0, z]}>
              <mesh position={[0, 0.95, 0]} castShadow>
                <cylinderGeometry args={[0.055, 0.07, 1.9, 6]} />
                <meshStandardMaterial color="#161b1c" metalness={0.7} roughness={0.58} />
              </mesh>
              <mesh position={[0, 1.98, 0]} rotation={[0, 0, Math.PI / 4]}>
                <coneGeometry args={[0.13, 0.32, 4]} />
                <meshStandardMaterial color="#171c1d" metalness={0.72} roughness={0.55} />
              </mesh>
            </group>
          ))}
          <mesh position={[x, 0.72, -21]}>
            <boxGeometry args={[0.08, 0.1, 72]} />
            <meshStandardMaterial color="#171c1d" metalness={0.72} roughness={0.55} />
          </mesh>
          <mesh position={[x, 1.5, -21]}>
            <boxGeometry args={[0.08, 0.09, 72]} />
            <meshStandardMaterial color="#171c1d" metalness={0.72} roughness={0.55} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function BoundaryHedge() {
  const hedge = useRef<THREE.InstancedMesh>(null);
  const clumps = useMemo(() => {
    const result: Array<{ position: [number, number, number]; scale: [number, number, number]; rotation: number; color: THREE.Color }> = [];
    for (const side of [-1, 1]) {
      for (let index = 0; index < 27; index += 1) {
        const z = 12.5 - index * 2.65;
        const height = 1.85 + ((index * 7) % 5) * 0.12;
        result.push({
          position: [side * (11.45 + Math.sin(index * 1.7) * 0.16), height * 0.56, z],
          scale: [1.25 + (index % 3) * 0.1, height, 1.55 + ((index + 1) % 4) * 0.08],
          rotation: side * 0.08 + Math.sin(index * 2.2) * 0.07,
          color: new THREE.Color(index % 3 === 0 ? '#173522' : (index % 2 ? '#1d3d28' : '#122e1e')),
        });
      }
    }
    return result;
  }, []);

  useLayoutEffect(() => {
    if (!hedge.current) return;
    const transform = new THREE.Object3D();
    clumps.forEach((clump, index) => {
      transform.position.set(...clump.position);
      transform.rotation.set(0, clump.rotation, 0);
      transform.scale.set(...clump.scale);
      transform.updateMatrix();
      hedge.current?.setMatrixAt(index, transform.matrix);
      hedge.current?.setColorAt(index, clump.color);
    });
    hedge.current.instanceMatrix.needsUpdate = true;
    if (hedge.current.instanceColor) hedge.current.instanceColor.needsUpdate = true;
  }, [clumps]);

  return (
    <instancedMesh ref={hedge} args={[undefined, undefined, clumps.length]} castShadow receiveShadow>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial vertexColors color="#ffffff" roughness={1} />
    </instancedMesh>
  );
}

function GroundDetails() {
  const tufts = useMemo(() => Array.from({ length: 46 }, (_, index) => {
    let x = Math.sin(index * 4.31) * 9.2;
    if (Math.abs(x) < 3.2) x += x < 0 ? -3.2 : 3.2;
    return {
      x,
      z: 11 - ((index * 7.7) % 66),
      scale: 0.55 + (index % 5) * 0.12,
      rotation: index * 1.77,
    };
  }), []);
  const stones = useMemo(() => Array.from({ length: 16 }, (_, index) => ({
    x: (index % 2 ? 1 : -1) * (4.8 + ((index * 1.9) % 4.3)),
    z: 7 - ((index * 9.3) % 60),
    scale: 0.45 + (index % 4) * 0.13,
  })), []);
  const leaves = useMemo(() => Array.from({ length: 28 }, (_, index) => ({
    x: Math.sin(index * 2.83) * 9.4,
    z: 10 - ((index * 6.7) % 65),
    rotation: index * 0.91,
    color: index % 3 === 0 ? '#5a4229' : (index % 2 ? '#403822' : '#493629'),
  })), []);
  const mossPatches = useMemo(() => Array.from({ length: 13 }, (_, index) => ({
    x: (index % 2 ? 1 : -1) * (3.2 + ((index * 2.1) % 5.2)),
    z: 8 - ((index * 8.4) % 62),
    scaleX: 1.2 + (index % 4) * 0.45,
    scaleZ: 0.7 + (index % 3) * 0.35,
  })), []);

  return (
    <group>
      {tufts.map((tuft, index) => (
        <group key={index} position={[tuft.x, 0.08, tuft.z]} rotation={[0, tuft.rotation, 0]} scale={tuft.scale}>
          <mesh position={[-0.12, 0.2, 0]} rotation={[0, 0, -0.2]}>
            <coneGeometry args={[0.08, 0.48, 4]} />
            <meshStandardMaterial color={index % 3 === 0 ? '#263525' : '#1e2d20'} roughness={1} />
          </mesh>
          <mesh position={[0.11, 0.16, 0.03]} rotation={[0, 0, 0.25]}>
            <coneGeometry args={[0.07, 0.4, 4]} />
            <meshStandardMaterial color="#253123" roughness={1} />
          </mesh>
        </group>
      ))}
      {stones.map((stone, index) => (
        <mesh key={index} position={[stone.x, 0.1, stone.z]} scale={stone.scale} rotation={[0.2, index, 0.1]} castShadow>
          <dodecahedronGeometry args={[0.42, 0]} />
          <meshStandardMaterial color={index % 2 ? '#39413d' : '#414641'} roughness={1} />
        </mesh>
      ))}
      {mossPatches.map((patch, index) => (
        <mesh key={`moss-${index}`} position={[patch.x, 0.006, patch.z]} rotation={[-Math.PI / 2, 0, index * 0.73]} scale={[patch.scaleX, patch.scaleZ, 1]} receiveShadow>
          <circleGeometry args={[1, 14]} />
          <meshStandardMaterial color={index % 2 ? '#233421' : '#2c3c26'} roughness={1} transparent opacity={0.58} depthWrite={false} />
        </mesh>
      ))}
      {leaves.map((leaf, index) => (
        <mesh key={`leaf-${index}`} position={[leaf.x, 0.035, leaf.z]} rotation={[-Math.PI / 2, 0, leaf.rotation]}>
          <planeGeometry args={[0.16, 0.08]} />
          <meshStandardMaterial color={leaf.color} roughness={1} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

function DriftingMist() {
  const mist = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!mist.current) return;
    mist.current.position.x = Math.sin(state.clock.elapsedTime * 0.07) * 1.2;
  });

  return (
    <group ref={mist}>
      {[
        [-5, 0.22, -2, 7, 2.2], [5, 0.2, -15, 8, 2.5], [-4, 0.24, -30, 9, 2.8], [3, 0.2, -45, 8, 2.3],
      ].map(([x, y, z, width, height], index) => (
        <mesh key={index} position={[x, y, z]} rotation={[-Math.PI / 2, 0, index * 0.3]} scale={[width, height, 1]}>
          <circleGeometry args={[1, 32]} />
          <meshBasicMaterial
            color="#9ba9a5"
            transparent
            opacity={0.035}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function Bush({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[-0.52, 0.45, 0]} scale={[1.2, 0.8, 1]} castShadow>
        <icosahedronGeometry args={[0.72, 1]} />
        <meshStandardMaterial color="#193524" roughness={1} />
      </mesh>
      <mesh position={[0.36, 0.52, 0.08]} scale={[1.15, 0.82, 1]} castShadow>
        <icosahedronGeometry args={[0.8, 1]} />
        <meshStandardMaterial color="#122c1e" roughness={1} />
      </mesh>
      <mesh position={[0.02, 0.72, -0.1]} scale={[0.95, 0.72, 0.86]} castShadow>
        <icosahedronGeometry args={[0.66, 1]} />
        <meshStandardMaterial color="#20402c" roughness={1} />
      </mesh>
    </group>
  );
}

function LowVegetation() {
  const clusters = useMemo(() => [
    [-9.3, 0, 10.2, 1.15], [-6.9, 0, 7.8, 0.95], [7.2, 0, 8.2, 1.2], [9.2, 0, 2.3, 0.92],
    [-9.0, 0, -2.5, 1.05], [-6.7, 0, -16.8, 0.88], [8.7, 0, -19.5, 1.08], [6.8, 0, -37.0, 0.9],
    [-9.1, 0, -39.0, 1.12], [8.9, 0, -53.0, 1.05], [-7.5, 0, -54.0, 0.9], [5.4, 0, -7.7, 0.78],
    [-5.0, 0, -19.8, 0.82], [5.3, 0, -43.8, 0.78],
  ] as Array<[number, number, number, number]>, []);

  return (
    <group>
      {clusters.map(([x, y, z, scale], index) => (
        <group key={index} position={[x, y, z]} rotation={[0, index * 1.37, 0]} scale={scale}>
          <Bush position={[0, 0, 0]} scale={0.72} />
          <Bush position={[0.92, 0, 0.18]} scale={0.48} />
          <Bush position={[-0.72, 0, -0.2]} scale={0.4} />
          {[-1.12, -0.5, 0.45, 1.08].map((offset, bladeIndex) => (
            <mesh key={offset} position={[offset, 0.34, 0.42 - bladeIndex * 0.16]} rotation={[0, 0, offset * 0.18]}>
              <coneGeometry args={[0.09, 0.72 + bladeIndex * 0.08, 5]} />
              <meshStandardMaterial color={bladeIndex % 2 ? '#29402b' : '#344b31'} roughness={1} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function WeatheredBench() {
  return (
    <group position={[-7.7, 0, -19.4]} rotation={[0, 0.52, 0]}>
      {[-0.82, 0.82].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.4, 0]} castShadow>
            <boxGeometry args={[0.12, 0.8, 0.12]} />
            <meshStandardMaterial color="#202421" metalness={0.45} roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.38, 0.54]} rotation={[0.12, 0, 0]} castShadow>
            <boxGeometry args={[0.12, 0.78, 0.12]} />
            <meshStandardMaterial color="#202421" metalness={0.45} roughness={0.72} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.78, 0]} rotation={[-0.04, 0, 0.01]} castShadow>
        <boxGeometry args={[2.15, 0.18, 0.62]} />
        <meshStandardMaterial color="#554535" roughness={0.96} />
      </mesh>
      {[-0.2, 0.25, 0.7].map((y, index) => (
        <mesh key={y} position={[0, 1.15 + y, 0.48]} rotation={[0.05, 0, index === 1 ? -0.015 : 0.01]} castShadow>
          <boxGeometry args={[2.2, 0.18, 0.13]} />
          <meshStandardMaterial color={index === 1 ? '#493b30' : '#5b4937'} roughness={0.98} />
        </mesh>
      ))}
    </group>
  );
}

function WelcomeSign() {
  return (
    <group position={[2.35, 0, 7.05]} rotation={[0, -0.11, 0]}>
      {[-0.86, 0.86].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 1.12, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.13, 2.24, 7]} />
            <meshStandardMaterial color="#30281f" roughness={1} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.18, 0.24, 0.16, 8]} />
            <meshStandardMaterial color="#3c403b" roughness={1} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.72, 0]} rotation={[0, 0, -0.015]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 1.18, 0.16]} />
        <meshStandardMaterial color="#352f27" roughness={1} />
      </mesh>
      <mesh position={[0, 1.72, 0.09]} rotation={[0, 0, -0.015]}>
        <planeGeometry args={[2.02, 1]} />
        <meshStandardMaterial color="#40382e" roughness={1} />
      </mesh>
      {[
        { position: [-0.56, 1.95, 0.104] as [number, number, number], scale: [0.48, 0.018, 1] as [number, number, number], rotation: -0.08 },
        { position: [0.42, 1.55, 0.104] as [number, number, number], scale: [0.62, 0.014, 1] as [number, number, number], rotation: 0.035 },
        { position: [-0.18, 1.27, 0.104] as [number, number, number], scale: [0.28, 0.012, 1] as [number, number, number], rotation: -0.04 },
      ].map((mark, index) => (
        <mesh key={index} position={mark.position} rotation={[0, 0, mark.rotation]} scale={mark.scale}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial color="#211d18" transparent opacity={0.72} depthWrite={false} />
        </mesh>
      ))}
      <mesh position={[0.76, 1.56, 0.105]} scale={[0.09, 0.14, 1]}>
        <circleGeometry args={[1, 12]} />
        <meshBasicMaterial color="#27231d" transparent opacity={0.7} depthWrite={false} />
      </mesh>
      <mesh position={[-0.78, 1.32, 0.102]} rotation={[0, 0, -0.22]} scale={[0.62, 0.18, 0.04]}>
        <sphereGeometry args={[0.52, 9, 6]} />
        <meshStandardMaterial color="#29402b" roughness={1} />
      </mesh>
      <mesh position={[0.7, 2.18, 0.103]} rotation={[0, 0, 0.18]} scale={[0.52, 0.13, 0.04]}>
        <sphereGeometry args={[0.46, 9, 6]} />
        <meshStandardMaterial color="#243927" roughness={1} />
      </mesh>
      <Text
        position={[0, 1.98, 0.115]}
        rotation={[0, 0, -0.015]}
        maxWidth={1.92}
        fontSize={0.135}
        letterSpacing={0.015}
        textAlign="center"
        anchorX="center"
        anchorY="middle"
        color="#aaa38d"
        fillOpacity={0.88}
        outlineWidth={0.003}
        outlineColor="#211d18"
        outlineOpacity={0.82}
      >
        The Deprecated Gardens
      </Text>
      <Text
        position={[0, 1.66, 0.115]}
        rotation={[0, 0, -0.015]}
        maxWidth={1.7}
        fontSize={0.085}
        lineHeight={1.18}
        textAlign="center"
        anchorX="center"
        anchorY="middle"
        color="#8e8b7d"
        fillOpacity={0.82}
        outlineWidth={0.002}
        outlineColor="#211d18"
        outlineOpacity={0.7}
      >
        A dignified final resting place for projects that never made it to production.
      </Text>
      <Text
        position={[0, 1.35, 0.115]}
        rotation={[0, 0, -0.015]}
        maxWidth={1.6}
        fontSize={0.075}
        letterSpacing={0.16}
        textAlign="center"
        anchorX="center"
        anchorY="middle"
        color="#9a8056"
        fillOpacity={0.82}
        outlineWidth={0.002}
        outlineColor="#211d18"
        outlineOpacity={0.72}
      >
        REST IN CODE
      </Text>
    </group>
  );
}

function GraveLantern({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.23, 0.24, 8]} />
        <meshStandardMaterial color="#202321" metalness={0.55} roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.47, 0]} castShadow>
        <boxGeometry args={[0.34, 0.5, 0.34]} />
        <meshStandardMaterial color="#704d2d" emissive="#bd692c" emissiveIntensity={1.9} transparent opacity={0.92} />
      </mesh>
      <mesh position={[0, 0.78, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.3, 0.22, 4]} />
        <meshStandardMaterial color="#1c201e" metalness={0.58} roughness={0.55} />
      </mesh>
      <pointLight position={[0, 0.5, 0]} color="#ef9d4e" intensity={4.5} distance={3.4} decay={2} />
    </group>
  );
}

function FlyingBirds() {
  const flock = useRef<THREE.Group>(null);
  const returningFlock = useRef<THREE.Group>(null);
  const perched = useRef<THREE.Group>(null);

  useFrame((state) => {
    const elapsed = state.clock.elapsedTime;
    const cycle = elapsed % 34;
    if (flock.current) {
      flock.current.visible = cycle > 8 && cycle < 20;
      flock.current.position.set(-19 + (cycle - 8) * 3.3, 4.6 + Math.sin(elapsed * 0.9) * 0.3, -31 - Math.sin(elapsed * 0.22) * 7);
    }
    if (returningFlock.current) {
      returningFlock.current.visible = cycle > 2 && cycle < 11;
      returningFlock.current.position.set(18 - (cycle - 2) * 3.6, 3.55 + Math.sin(elapsed * 1.1) * 0.24, -3.5 + Math.sin(elapsed * 0.3) * 2.5);
      returningFlock.current.rotation.y = Math.PI;
    }
    if (perched.current) {
      const takeoff = cycle > 25;
      perched.current.position.set(9.7 - (takeoff ? (cycle - 25) * 1.65 : 0), 2.05 + (takeoff ? (cycle - 25) * 0.35 : 0), -10 - (takeoff ? (cycle - 25) * 1.1 : 0));
      perched.current.rotation.y = -0.8 + Math.sin(elapsed * 0.35) * 0.08;
    }
  });

  const bird = (key: string, position: [number, number, number], scale: number) => (
    <group key={key} position={position} scale={scale}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.08, 0.3, 3, 6]} />
        <meshStandardMaterial color="#080b0c" roughness={0.9} />
      </mesh>
      <mesh position={[-0.22, 0.02, 0]} rotation={[0, 0, 0.38]} scale={[0.5, 0.08, 0.25]}>
        <sphereGeometry args={[0.55, 8, 6]} />
        <meshStandardMaterial color="#0b0f10" roughness={0.9} />
      </mesh>
      <mesh position={[0.22, 0.02, 0]} rotation={[0, 0, -0.38]} scale={[0.5, 0.08, 0.25]}>
        <sphereGeometry args={[0.55, 8, 6]} />
        <meshStandardMaterial color="#0b0f10" roughness={0.9} />
      </mesh>
    </group>
  );

  return (
    <group>
      <group ref={flock}>
        {bird('bird-a', [0, 0, 0], 0.68)}
        {bird('bird-b', [-1.1, 0.65, -0.5], 0.52)}
        {bird('bird-c', [-2.15, -0.08, 0.35], 0.46)}
      </group>
      <group ref={returningFlock}>
        {bird('returning-bird-a', [0, 0, 0], 0.72)}
        {bird('returning-bird-b', [1.15, 0.48, -0.42], 0.56)}
        {bird('returning-bird-c', [2.05, -0.06, 0.28], 0.48)}
      </group>
      <group ref={perched}>
        {bird('perched-bird', [0, 0, 0], 0.62)}
      </group>
    </group>
  );
}

function LampPost({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  const neck = useMemo(
    () => new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.25, 0),
      new THREE.Vector3(0.02, 2.92, 0),
      new THREE.Vector3(0.28, 3.25, 0),
      new THREE.Vector3(0.72, 3.19, 0),
    ]),
    [],
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.34, 0.24, 10]} />
        <meshStandardMaterial color="#202321" metalness={0.58} roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.065, 0.1, 2.25, 8]} />
        <meshStandardMaterial color="#171918" metalness={0.62} roughness={0.68} />
      </mesh>
      <mesh castShadow>
        <tubeGeometry args={[neck, 22, 0.055, 7, false]} />
        <meshStandardMaterial color="#171918" metalness={0.62} roughness={0.68} />
      </mesh>
      <mesh position={[0.72, 3.08, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.38, 0.22, 12]} />
        <meshStandardMaterial color="#1b1c1a" metalness={0.66} roughness={0.72} />
      </mesh>
      <mesh position={[0.72, 2.9, 0]} scale={[1, 0.82, 1]}>
        <sphereGeometry args={[0.17, 12, 10]} />
        <meshStandardMaterial color="#d6a064" emissive="#c1742d" emissiveIntensity={2.7} transparent opacity={0.86} />
      </mesh>
      <mesh position={[0, 2.33, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.17, 0.025, 6, 18, Math.PI * 1.35]} />
        <meshStandardMaterial color="#242722" metalness={0.5} roughness={0.82} />
      </mesh>
      <pointLight position={[0.72, 2.82, 0]} color="#f2ad5c" intensity={23} distance={8.5} decay={2} />
    </group>
  );
}

function MemorialProps() {
  const candles: Array<[number, number, number]> = [
    [-4.65, 0, 2.8], [4.55, 0, -5.0], [-6.6, 0, -14.2], [6.55, 0, -25.3], [-3.35, 0, -26.4],
  ];
  const wreaths: Array<[number, number, number]> = [
    [-5.8, 0, -7.6], [5.6, 0, -18.2], [-5.3, 0, -42.2],
  ];
  const flowers: Array<[number, number, number]> = [
    [-3.0, 0, 3.2], [3.15, 0, -10.4], [5.15, 0, -32.8], [-4.85, 0, -49.0],
  ];

  return (
    <group>
      {candles.map((position, index) => (
        <group key={`candle-${index}`} position={position} scale={0.72 + (index % 2) * 0.18}>
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.08, 0.09, 0.32, 10]} />
            <meshStandardMaterial color="#c8b99b" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.38, 0]} scale={[0.55, 1, 0.55]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial color="#ffd17f" emissive="#d98232" emissiveIntensity={2.4} />
          </mesh>
        </group>
      ))}
      {wreaths.map((position, index) => (
        <group key={`wreath-${index}`} position={position} rotation={[-Math.PI / 2, 0, index * 0.45]}>
          <mesh position={[0, 0, 0.06]}>
            <torusGeometry args={[0.28, 0.09, 7, 18]} />
            <meshStandardMaterial color={index % 2 ? '#38543a' : '#304934'} roughness={1} />
          </mesh>
          <mesh position={[0.2, -0.15, 0.12]}>
            <sphereGeometry args={[0.07, 8, 8]} />
            <meshStandardMaterial color="#6e4d55" roughness={1} />
          </mesh>
        </group>
      ))}
      {flowers.map((position, index) => (
        <group key={`flowers-${index}`} position={position} rotation={[0, index * 0.8, 0]}>
          {[-0.13, 0, 0.14].map((x, flowerIndex) => (
            <group key={x} position={[x, 0, flowerIndex % 2 ? 0.05 : -0.04]}>
              <mesh position={[0, 0.2 + flowerIndex * 0.035, 0]} rotation={[0, 0, x]}>
                <cylinderGeometry args={[0.012, 0.018, 0.42 + flowerIndex * 0.06, 5]} />
                <meshStandardMaterial color="#36513a" roughness={1} />
              </mesh>
              <mesh position={[0, 0.43 + flowerIndex * 0.07, 0]}>
                <sphereGeometry args={[0.075, 8, 6]} />
                <meshStandardMaterial color={flowerIndex === 1 ? '#8b777d' : '#78636c'} roughness={1} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

interface PrototypeGraveProps {
  grave: Grave | null;
  index: number;
  plotId: string;
  plot: PrototypePlot;
  onSelect: () => void;
}

function StoneWeathering({ index, variant }: { index: number; variant: number }) {
  const frontZ = variant >= 2 ? 0.405 : 0.275;
  const style = index % 3;

  if (style === 0) {
    const crackPosition: [number, number, number] = variant >= 2
      ? [0.54, 1.04, frontZ]
      : [0.48, 2.02, frontZ];
    return (
      <group position={crackPosition}>
        <Line
          points={[[0.28, 0.3, 0], [0.1, 0.14, 0], [0.2, -0.02, 0], [0.02, -0.2, 0], [0.08, -0.34, 0]]}
          color="#3d4541"
          lineWidth={0.65}
          transparent
          opacity={0.68}
        />
        <Line
          points={[[0.1, 0.14, 0], [-0.04, 0.09, 0], [-0.14, -0.03, 0]]}
          color="#434b47"
          lineWidth={0.48}
          transparent
          opacity={0.58}
        />
        <Line
          points={[[0.2, -0.02, 0], [0.35, -0.1, 0], [0.4, -0.22, 0]]}
          color="#434b47"
          lineWidth={0.45}
          transparent
          opacity={0.54}
        />
      </group>
    );
  }

  if (style === 1) {
    return (
      <group>
        {[
          [-0.76, 0.34, 0.44, 0.38], [-0.62, 0.55, frontZ, 0.27], [-0.7, 0.78, frontZ, 0.18],
          [0.72, 0.32, 0.42, 0.3],
        ].map(([x, y, z, scale], mossIndex) => (
          <mesh key={mossIndex} position={[x, y, z]} scale={[scale, scale * 0.55, 0.08]}>
            <sphereGeometry args={[0.55, 9, 7]} />
            <meshStandardMaterial color={mossIndex % 2 ? '#29442b' : '#355238'} roughness={1} />
          </mesh>
        ))}
      </group>
    );
  }

  return (
    <group position={[-0.58, variant >= 2 ? 0.68 : 1.18, frontZ]}>
      <mesh position={[0, 0.05, 0]} rotation={[0, 0, -0.22]}>
        <cylinderGeometry args={[0.018, 0.025, 1.25, 6]} />
        <meshStandardMaterial color="#29452d" roughness={1} />
      </mesh>
      {[
        [-0.12, -0.42, -0.45], [0.12, -0.18, 0.42], [-0.08, 0.08, -0.5], [0.12, 0.34, 0.48], [-0.05, 0.57, -0.35],
      ].map(([x, y, rotation], leafIndex) => (
        <mesh key={leafIndex} position={[x, y, 0.02]} rotation={[0, 0, rotation]} scale={[0.16, 0.08, 0.035]}>
          <sphereGeometry args={[0.72, 8, 6]} />
          <meshStandardMaterial color={leafIndex % 2 ? '#315335' : '#29492f'} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function PrototypeGrave({ grave, index, plotId, plot, onSelect }: PrototypeGraveProps) {
  const [hovered, setHovered] = useState(false);
  const title = grave?.projectName ?? '';
  const isLong = title.length > 22;
  const burialYear = grave ? new Date(grave.burialDate).getUTCFullYear().toString() : '';
  const variant = plot.variant;
  const stoneColor = hovered ? '#89908a' : (index % 2 ? '#747c77' : '#7c827d');
  const panelColor = hovered ? '#7c847e' : '#69716d';
  const inscriptionPosition: [number, number, number] = variant === 2
    ? [0, 0.72, 0.37]
    : variant === 3
      ? [0, 0.69, 0.37]
      : [0, 1.32, 0.265];

  useEffect(() => {
    if (!hovered) return;
    const previous = document.body.style.cursor;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = previous;
    };
  }, [hovered]);

  return (
    <group
      position={plot.position}
      rotation={[0, plot.rotationY, 0]}
      scale={plot.scale}
      onClick={(event) => {
        stopPointer(event);
        onSelect();
      }}
      onPointerDown={stopPointer}
    >
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.35, 0.16, 0.92]} />
        <meshStandardMaterial color="#4c554f" roughness={1} />
      </mesh>
      <mesh position={[0, 0.23, -0.01]} castShadow receiveShadow>
        <boxGeometry args={[2.05, 0.3, 0.75]} />
        <meshStandardMaterial color="#5b645f" roughness={1} />
      </mesh>

      {variant === 0 && (
        <RoundedBox args={[1.72, 2.32, 0.46]} radius={0.38} smoothness={4} position={[0, 1.42, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={stoneColor} roughness={0.97} />
        </RoundedBox>
      )}

      {variant === 1 && (
        <group>
          <mesh position={[0, 1.24, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.58, 1.85, 0.46]} />
            <meshStandardMaterial color={stoneColor} roughness={0.98} />
          </mesh>
          <mesh position={[0, 2.2, 0]} rotation={[0, 0, Math.PI / 4]} castShadow>
            <boxGeometry args={[1.12, 1.12, 0.46]} />
            <meshStandardMaterial color={stoneColor} roughness={0.98} />
          </mesh>
          <mesh position={[0, 2.68, 0]} castShadow>
            <sphereGeometry args={[0.18, 10, 8]} />
            <meshStandardMaterial color="#68716c" roughness={1} />
          </mesh>
        </group>
      )}

      {variant === 2 && (
        <group>
          <RoundedBox args={[1.82, 1.13, 0.6]} radius={0.12} smoothness={3} position={[0, 0.77, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={stoneColor} roughness={0.98} />
          </RoundedBox>
          <mesh position={[0, 2.03, 0]} castShadow>
            <boxGeometry args={[0.42, 1.95, 0.43]} />
            <meshStandardMaterial color="#727a75" roughness={0.98} />
          </mesh>
          <mesh position={[0, 2.33, 0]} castShadow>
            <boxGeometry args={[1.3, 0.38, 0.43]} />
            <meshStandardMaterial color="#727a75" roughness={0.98} />
          </mesh>
          <mesh position={[0, 2.94, 0]} castShadow>
            <sphereGeometry args={[0.24, 12, 10]} />
            <meshStandardMaterial color="#6b746f" roughness={1} />
          </mesh>
        </group>
      )}

      {variant === 3 && (
        <group>
          <RoundedBox args={[1.84, 1.08, 0.66]} radius={0.1} smoothness={3} position={[0, 0.73, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={stoneColor} roughness={0.98} />
          </RoundedBox>
          <mesh position={[0, 1.95, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.62, 2.15, 4]} />
            <meshStandardMaterial color="#737b76" roughness={0.98} />
          </mesh>
          <mesh position={[0, 3.04, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.38, 0.68, 4]} />
            <meshStandardMaterial color="#68716c" roughness={1} />
          </mesh>
        </group>
      )}

      <mesh position={[inscriptionPosition[0], inscriptionPosition[1], inscriptionPosition[2] - 0.02]}>
        <planeGeometry args={variant >= 2 ? [1.48, 0.72] : [1.38, 0.92]} />
        <meshStandardMaterial color={panelColor} roughness={1} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      <StoneWeathering index={index} variant={variant} />

      <mesh
        position={[0, 1.5, 0.48]}
        onClick={(event) => {
          stopPointer(event);
          onSelect();
        }}
        onPointerDown={stopPointer}
        onPointerOver={(event) => {
          stopPointer(event);
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={[2.45, 3.25, 0.12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {grave && (
        <group>
          <Text
            position={[inscriptionPosition[0], inscriptionPosition[1] + 0.23, inscriptionPosition[2] + 0.012]}
            maxWidth={1.1}
            fontSize={0.105}
            letterSpacing={0.12}
            textAlign="center"
            anchorX="center"
            anchorY="middle"
            color="#292f2c"
            fillOpacity={0.9}
            outlineWidth={0.003}
            outlineColor="#9aa19b"
            outlineOpacity={0.14}
            depthOffset={-2}
          >
            R.I.P.
          </Text>
          <Text
            position={[inscriptionPosition[0], inscriptionPosition[1], inscriptionPosition[2] + 0.012]}
            maxWidth={variant >= 2 ? 1.3 : 1.24}
            fontSize={isLong ? 0.14 : 0.19}
            lineHeight={0.88}
            letterSpacing={-0.025}
            textAlign="center"
            anchorX="center"
            anchorY="middle"
            color="#202522"
            fillOpacity={0.94}
            outlineWidth={0.005}
            outlineColor="#929a94"
            outlineOpacity={0.16}
            depthOffset={-2}
          >
            {title}
          </Text>
          <Text
            position={[inscriptionPosition[0], inscriptionPosition[1] - 0.25, inscriptionPosition[2] + 0.012]}
            maxWidth={1.05}
            fontSize={0.1}
            letterSpacing={0.08}
            textAlign="center"
            anchorX="center"
            anchorY="middle"
            color="#292f2c"
            fillOpacity={0.9}
            outlineWidth={0.003}
            outlineColor="#9aa19b"
            outlineOpacity={0.14}
            depthOffset={-2}
          >
            {burialYear}
          </Text>
        </group>
      )}
      <Html transform center position={[0, 1.5, 0.54]} distanceFactor={4.25}>
        <button
          className={styles.graveHitTarget}
          type="button"
          aria-label={grave ? `Open grave: ${grave.projectName}` : `Bury a project in plot ${plotId.replace('old-yard-', '')}`}
          onClick={(event) => {
            event.stopPropagation();
            onSelect();
          }}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
        />
      </Html>

      <mesh position={[0, 0.025, 0.18]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.36, 13]} />
        <meshStandardMaterial color="#1d291e" roughness={1} />
      </mesh>
      <mesh position={[-0.7, 0.32, 0.37]} scale={[0.65, 0.22, 0.12]}>
        <sphereGeometry args={[0.46, 12, 8]} />
        <meshStandardMaterial color="#30452d" roughness={1} />
      </mesh>
      <mesh position={[0.78, 0.18, 0.35]} scale={[0.5, 0.18, 0.1]}>
        <sphereGeometry args={[0.4, 10, 8]} />
        <meshStandardMaterial color="#263d28" roughness={1} />
      </mesh>
      {[-0.92, 0.92].map((x) => (
        <group key={x} position={[x, 0.07, 0.24]} rotation={[0, x, 0]}>
          <mesh position={[-0.05, 0.18, 0]} rotation={[0, 0, -0.22]}>
            <coneGeometry args={[0.055, 0.42, 4]} />
            <meshStandardMaterial color="#30442d" roughness={1} />
          </mesh>
          <mesh position={[0.08, 0.15, 0]} rotation={[0, 0, 0.28]}>
            <coneGeometry args={[0.05, 0.35, 4]} />
            <meshStandardMaterial color="#263a28" roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Crow() {
  const crow = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!crow.current) return;
    crow.current.rotation.y = -0.32 + Math.sin(state.clock.elapsedTime * 0.42) * 0.045;
  });

  return (
    <group ref={crow} position={[1.65, 6.08, 0.05]} rotation={[0, -0.32, 0]} scale={0.62}>
      <mesh position={[0, 0.28, 0]} rotation={[0.04, 0, -0.12]} castShadow>
        <sphereGeometry args={[0.42, 12, 10]} />
        <meshStandardMaterial color="#080b0c" roughness={0.9} />
      </mesh>
      <mesh position={[-0.03, 0.73, 0.02]} castShadow>
        <sphereGeometry args={[0.27, 12, 10]} />
        <meshStandardMaterial color="#07090a" roughness={0.9} />
      </mesh>
      <mesh position={[0.04, 0.77, -0.29]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.1, 0.38, 5]} />
        <meshStandardMaterial color="#171b1d" roughness={0.85} />
      </mesh>
      <mesh position={[0.34, 0.32, 0]} rotation={[0.02, -0.08, -0.45]} scale={[0.26, 0.62, 0.12]}>
        <sphereGeometry args={[0.62, 10, 8]} />
        <meshStandardMaterial color="#0c1012" roughness={0.92} />
      </mesh>
      <mesh position={[-0.2, -0.2, 0.02]} rotation={[0, 0, -0.2]}>
        <coneGeometry args={[0.22, 0.75, 5]} />
        <meshStandardMaterial color="#090c0d" roughness={0.92} />
      </mesh>
      {[-0.13, 0.13].map((x) => (
        <group key={x} position={[x, -0.13, 0]}>
          <mesh position={[0, -0.32, 0]}>
            <cylinderGeometry args={[0.018, 0.023, 0.56, 5]} />
            <meshStandardMaterial color="#151818" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function CemeteryGate({ onSelect }: { onSelect: () => void }) {
  const [hovered, setHovered] = useState(false);
  const courses = [0.48, 1.3, 2.12, 2.94, 3.76, 4.58];
  const gateBars = [-2.85, -2.3, -1.75, -1.2, -0.65, 0.65, 1.2, 1.75, 2.3, 2.85];

  return (
    <group position={[0, 0, -56]}>
      {[-4.1, 4.1].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {courses.map((y, index) => (
            <mesh key={y} position={[index % 2 ? 0.05 : -0.04, y, 0]} rotation={[0, index % 2 ? 0.025 : -0.02, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.28, 0.76, 1.34]} />
              <meshStandardMaterial color={hovered ? '#747b76' : (index % 2 ? '#59615d' : '#626964')} roughness={1} />
            </mesh>
          ))}
          <mesh position={[0, 5.25, 0]} castShadow>
            <boxGeometry args={[1.58, 0.34, 1.58]} />
            <meshStandardMaterial color="#707772" roughness={1} />
          </mesh>
          <mesh position={[0, 5.58, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.56, 0.72, 4]} />
            <meshStandardMaterial color="#636b66" roughness={1} />
          </mesh>
          <mesh position={[x < 0 ? 0.44 : -0.42, 1.1, 0.69]} scale={[0.42, 1.45, 0.12]}>
            <sphereGeometry args={[0.72, 12, 8]} />
            <meshStandardMaterial color="#334a32" roughness={1} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 5.0, 0]} rotation={[0, 0, 0]} castShadow>
        <torusGeometry args={[4.1, 0.36, 8, 32, Math.PI]} />
        <meshStandardMaterial color={hovered ? '#777e79' : '#5e6661'} roughness={1} />
      </mesh>
      <mesh position={[0, 4.72, 0]} castShadow>
        <boxGeometry args={[5.6, 0.76, 0.64]} />
        <meshStandardMaterial color="#59615d" roughness={1} />
      </mesh>
      <mesh position={[0, 4.72, 0.34]}>
        <boxGeometry args={[3.55, 0.48, 0.05]} />
        <meshStandardMaterial color="#4a514e" roughness={1} />
      </mesh>
      <Html transform position={[0, 4.73, 0.39]} distanceFactor={7}>
        <div className={styles.inscription}>REST IN CODE</div>
      </Html>

      {gateBars.map((x) => (
        <group key={x} position={[x, 0, 0.12]}>
          <mesh position={[0, 1.85, 0]}>
            <cylinderGeometry args={[0.045, 0.055, 3.7, 7]} />
            <meshStandardMaterial color="#161b1c" metalness={0.76} roughness={0.48} />
          </mesh>
          <mesh position={[0, 3.84, 0]}>
            <coneGeometry args={[0.11, 0.28, 4]} />
            <meshStandardMaterial color="#161b1c" metalness={0.76} roughness={0.48} />
          </mesh>
        </group>
      ))}
      {[1.05, 2.65].map((y) => (
        <mesh key={y} position={[0, y, 0.12]}>
          <boxGeometry args={[6.45, 0.08, 0.09]} />
          <meshStandardMaterial color="#161b1c" metalness={0.76} roughness={0.48} />
        </mesh>
      ))}
      <Crow />
      <Html transform center position={[0, 3.1, 0.53]} distanceFactor={6}>
        <button
          className={styles.gateHitTarget}
          type="button"
          aria-label="Continue deeper into the graveyard"
          onClick={(event) => {
            event.stopPropagation();
            onSelect();
          }}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
        />
      </Html>
      <mesh
        position={[0, 3.2, 0]}
        onClick={(event) => {
          stopPointer(event);
          onSelect();
        }}
        onPointerDown={stopPointer}
        onPointerOver={(event) => {
          stopPointer(event);
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = '';
        }}
      >
        <boxGeometry args={[8.5, 6.8, 1]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

interface CemeteryWorldProps {
  assignments: Array<{ grave: Grave | null; plotId: string }>;
  onSelectGrave: (grave: Grave) => void;
  onSelectEmpty: (plotId: string) => void;
  onSelectGate: () => void;
  onDismiss: () => void;
  mobileInput: MutableRefObject<MovementInput>;
}

function CemeteryWorld({ assignments, onSelectGrave, onSelectEmpty, onSelectGate, onDismiss, mobileInput }: CemeteryWorldProps) {
  return (
    <>
      <color attach="background" args={['#071116']} />
      <fog attach="fog" args={['#0c191c', 17, 74]} />
      <NightSky />
      <ambientLight color="#9babb3" intensity={0.81} />
      <hemisphereLight color="#a7bdc9" groundColor="#263328" intensity={1.04} />
      <directionalLight
        position={[-12, 20, 8]}
        color="#b8cad7"
        intensity={2.4}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={20}
        shadow-camera-bottom={-45}
      />

      <mesh position={[0, -0.08, -21]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onDismiss}>
        <planeGeometry args={[25, 78]} />
        <meshStandardMaterial color="#253328" roughness={1} />
      </mesh>
      <StonePath />
      {SIDE_PATHS.map((points, index) => <StonePath key={index} points={points} sidePath />)}
      <BoundaryHedge />
      <IronFence />
      <GroundDetails />
      <DriftingMist />
      <MemorialProps />
      <LowVegetation />
      <WeatheredBench />
      <WelcomeSign />
      <GraveLantern position={[-4.9, 0, -13.8]} scale={0.88} />
      <GraveLantern position={[5.0, 0, -31.9]} scale={0.8} />
      <GraveLantern position={[-5.9, 0, -48.3]} scale={0.7} />
      <FlyingBirds />

      {[
        [-8, 0, 8, 1.1], [8.5, 0, 5, 1], [-9.2, 0, -6, 1.2], [9.2, 0, -12, 1.15],
        [-8.6, 0, -24, 1], [9, 0, -31, 1.15], [-8.5, 0, -43, 1], [8.4, 0, -48, 1.05],
      ].map(([x, y, z, scale], index) => (
        <Tree key={index} position={[x, y, z]} scale={scale} />
      ))}

      {[
        [-7.8, 0, 3.5], [7.4, 0, 0.5], [-8.0, 0, -10.5], [8.1, 0, -14], [-7.7, 0, -23], [8.0, 0, -29],
        [-8.0, 0, -35], [7.8, 0, -40], [-7.6, 0, -48], [6.8, 0, -51], [-3.9, 0, -8.5], [4.1, 0, -28.8],
      ].map(([x, y, z], index) => (
        <Bush key={index} position={[x, y, z]} scale={0.68 + (index % 3) * 0.13} />
      ))}

      <LampPost position={[-2.3, 0, -7]} />
      <LampPost position={[2.4, 0, -25]} rotationY={Math.PI} />
      <LampPost position={[-2.2, 0, -44]} />

      {PROTOTYPE_PLOTS.map((plot, index) => {
        const assignment = assignments[index];
        const grave = assignment?.grave ?? null;
        return (
          <PrototypeGrave
            key={index}
            index={index}
            grave={grave}
            plotId={assignment.plotId}
            plot={plot}
            onSelect={() => grave ? onSelectGrave(grave) : onSelectEmpty(assignment.plotId)}
          />
        );
      })}

      <CemeteryGate onSelect={onSelectGate} />
      <CameraMovement mobileInput={mobileInput} />
    </>
  );
}

export function Graveyard3DExperience() {
  const mobileInput = useRef<MovementInput>({ x: 0, y: 0 });
  const [graves, setGraves] = useState<Grave[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedGrave, setSelectedGrave] = useState<Grave | null>(null);
  const [localBurials, setLocalBurials] = useState<Record<string, Grave>>({});
  const [selectedEmptyPlot, setSelectedEmptyPlot] = useState<string | null>(null);
  const [gateMessage, setGateMessage] = useState(false);

  useEffect(() => {
    let active = true;
    fetchGraves()
      .then((loadedGraves) => {
        if (!active) return;
        setGraves(loadedGraves);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(error instanceof Error ? error.message : 'The graves could not be loaded.');
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!gateMessage) return;
    const timeout = window.setTimeout(() => setGateMessage(false), 2800);
    return () => window.clearTimeout(timeout);
  }, [gateMessage]);

  const placeholderPlotIds = useMemo(() => {
    const occupiedPlotIds = new Set(graves.map((grave) => grave.plotId));
    return CEMETERY_PLOTS.filter((plot) => !occupiedPlotIds.has(plot.plotId)).map((plot) => plot.plotId);
  }, [graves]);

  const visualAssignments = useMemo(() => PROTOTYPE_PLOTS.map((_, index) => {
    const existingGrave = graves[index] ?? null;
    if (existingGrave) return { grave: existingGrave, plotId: existingGrave.plotId };
    const plotId = placeholderPlotIds[index - graves.length] ?? CEMETERY_PLOTS[index]?.plotId ?? 'old-yard-18';
    return { grave: localBurials[plotId] ?? null, plotId };
  }), [graves, localBurials, placeholderPlotIds]);

  const selectedHotspot = useMemo(() => {
    if (!selectedGrave) return CEMETERY_PLOTS[0];
    return CEMETERY_PLOTS.find((plot) => plot.plotId === selectedGrave.plotId) ?? CEMETERY_PLOTS[0];
  }, [selectedGrave]);

  const openEmptyPlot = useCallback((plotId: string) => {
    setSelectedGrave(null);
    setSelectedEmptyPlot(plotId);
  }, []);

  const dismissSceneDetails = useCallback(() => {
    setSelectedGrave(null);
    setGateMessage(false);
  }, []);

  const handleBurial = useCallback(async (form: BurialFormData) => {
    if (!selectedEmptyPlot) throw new Error('Choose an empty burial plot.');
    const newGrave = await insertGrave(selectedEmptyPlot, form);
    setLocalBurials((current) => ({ ...current, [selectedEmptyPlot]: newGrave }));
    return newGrave;
  }, [selectedEmptyPlot]);

  return (
    <main className={styles.shell}>
      <div className={styles.canvas}>
        <Canvas
          camera={{ position: [0, 1.72, 12], fov: 58, near: 0.1, far: 120 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          shadows="basic"
          onPointerMissed={dismissSceneDetails}
        >
          <Suspense fallback={null}>
            <CemeteryWorld
              assignments={visualAssignments}
              onSelectGrave={(grave) => {
                setSelectedEmptyPlot(null);
                setSelectedGrave(grave);
              }}
              onSelectEmpty={openEmptyPlot}
              onSelectGate={() => setGateMessage(true)}
              onDismiss={dismissSceneDetails}
              mobileInput={mobileInput}
            />
          </Suspense>
        </Canvas>
      </div>

      <header className={styles.hud}>
        <h1>Project Graveyard</h1>
        <p className={styles.intro}>A cemetery for abandoned side projects.</p>
        <p className={styles.introGuide}>
          Wander among the headstones and read how other projects lived and died — or choose an empty grave to give your own project the dignified burial it deserves.
        </p>
      </header>
      <SiteMenu
        className="site-menu-3d"
        onExplore={() => { setSelectedGrave(null); setSelectedEmptyPlot(null); setGateMessage(false); }}
        onBury={() => {
          const firstEmpty = visualAssignments.find((assignment) => !assignment.grave);
          if (firstEmpty) openEmptyPlot(firstEmpty.plotId);
        }}
      />

      {loading && <p className={styles.loadNotice}>Reading the headstones…</p>}
      {loadError && <p className={`${styles.loadNotice} ${styles.loadError}`} role="alert">{loadError}</p>}
      <p className={styles.controls}>W/S to walk · A/D to turn · drag to look · click a grave</p>
      <MobileJoystick input={mobileInput} />
      {gateMessage && <p className={styles.status} role="status">The path continues...</p>}
      {selectedGrave && (
        <div className={styles.detailsBackdrop} onMouseDown={(event) => event.target === event.currentTarget && setSelectedGrave(null)}>
          <GraveDetails
            grave={selectedGrave}
            hotspot={selectedHotspot}
            locationLabel={getPlotLocationLabel(CEMETERY_AREA, selectedGrave.plotId)}
            onClose={() => setSelectedGrave(null)}
          />
        </div>
      )}

      {selectedEmptyPlot && (
        <BurialDialog
          plotId={selectedEmptyPlot}
          onClose={() => setSelectedEmptyPlot(null)}
          onBury={handleBurial}
        />
      )}
    </main>
  );
}

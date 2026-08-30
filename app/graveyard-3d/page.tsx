import type { Metadata } from 'next';
import { Graveyard3DExperience } from './Graveyard3DExperience';

export const metadata: Metadata = {
  title: 'Project Graveyard — Rest in Code',
  description: 'Walk among abandoned side projects in The Deprecated Gardens.',
};

export default function Graveyard3DPage() {
  return <Graveyard3DExperience />;
}

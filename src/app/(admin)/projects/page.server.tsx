import type { Metadata } from 'next';
import ProjectsPageClient from './page';

export const metadata: Metadata = {
  title: 'Projects | AntennaForge',
  description: 'Active AntennaForge projects with status and agent counts',
};

export default function ProjectsPage() {
  return <ProjectsPageClient />;
}

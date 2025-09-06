import type { Metadata } from 'next';
import AgentsPageClient from './page';

export const metadata: Metadata = {
  title: 'Agents | AntennaForge',
  description: 'Live AntennaForge agents with status and uptime',
};

export default function AgentsPage() {
  return <AgentsPageClient />;
}

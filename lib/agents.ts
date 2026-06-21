import fs from 'fs';
import path from 'path';

export interface Agent {
  id: string;
  name: string;
  icon: string;
  systemPrompt: string;
}

const DATA_PATH = path.join(process.cwd(), 'data', 'agents.json');

export function getAgents(): Agent[] {
  const raw = fs.readFileSync(DATA_PATH, 'utf-8');
  return JSON.parse(raw);
}

export function getAgent(id: string): Agent | undefined {
  return getAgents().find((a) => a.id === id);
}

export function addAgent(agent: Agent): Agent {
  const agents = getAgents();
  agents.push(agent);
  fs.writeFileSync(DATA_PATH, JSON.stringify(agents, null, 2) + '\n');
  return agent;
}

export function updateAgentPrompt(id: string, systemPrompt: string): Agent | undefined {
  const agents = getAgents();
  const agent = agents.find((a) => a.id === id);
  if (!agent) return undefined;
  agent.systemPrompt = systemPrompt;
  fs.writeFileSync(DATA_PATH, JSON.stringify(agents, null, 2) + '\n');
  return agent;
}

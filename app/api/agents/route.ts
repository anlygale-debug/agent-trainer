import { getAgents, addAgent } from "@/lib/agents";

export async function GET() {
  const agents = getAgents();
  return Response.json(agents);
}

export async function POST(req: Request) {
  const body = await req.json();
  const agent = addAgent(body);
  return Response.json(agent, { status: 201 });
}

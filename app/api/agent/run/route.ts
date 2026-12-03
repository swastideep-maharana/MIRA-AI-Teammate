import { auth } from "@clerk/nextjs/server";
import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const { userId, orgId } = await auth();
  if (!userId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const agentEngineUrl = process.env.AGENT_ENGINE_URL;
  const internalKey = process.env.AGENT_ENGINE_INTERNAL_KEY;
  if (!agentEngineUrl || !internalKey) {
    return new Response(
      JSON.stringify({ error: "AGENT_ENGINE_URL or AGENT_ENGINE_INTERNAL_KEY is not configured" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const body = await req.json();
  const upstreamRes = await fetch(`${agentEngineUrl.replace(/\/$/, "")}/api/v1/agent/run`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Internal-Api-Key": internalKey,
    },
    body: JSON.stringify({
      org_id: orgId ?? userId,
      project_id: body.project_id ?? "default_project",
      session_id: body.session_id,
      prompt: body.prompt,
    }),
  });

  if (!upstreamRes.ok || !upstreamRes.body) {
    const text = await upstreamRes.text().catch(() => "Upstream error");
    return new Response(text, { status: upstreamRes.status || 502 });
  }

  return new Response(upstreamRes.body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

const COOLDOWN_MS = 60_000;

let lastAcceptedAt = 0;

type VercelReq = {
  method?: string;
};

type VercelRes = {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
};

function isRenderDeployHook(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'api.render.com' &&
      parsed.pathname.startsWith('/deploy/')
    );
  } catch {
    return false;
  }
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ message: 'Method not allowed.' });
    return;
  }

  const trimmed = (process.env.RENDER_DEPLOY_HOOK_URL ?? '').trim();
  if (!trimmed) {
    res.status(503).json({ message: 'API redeploy is not configured.' });
    return;
  }

  if (!isRenderDeployHook(trimmed)) {
    res.status(500).json({ message: 'RENDER_DEPLOY_HOOK_URL is not a Render deploy hook.' });
    return;
  }

  const now = Date.now();
  if (now - lastAcceptedAt < COOLDOWN_MS) {
    res.status(429).json({
      message: 'A redeploy was just requested. Wait a minute and try again.',
    });
    return;
  }

  let response: Response;
  try {
    response = await fetch(trimmed, { method: 'POST' });
  } catch {
    res.status(502).json({ message: 'Could not reach Render to start the redeploy.' });
    return;
  }

  if (!response.ok) {
    res.status(502).json({ message: 'Render rejected the redeploy request.' });
    return;
  }

  lastAcceptedAt = now;
  res.status(200).json({
    message:
      'Render accepted the API redeploy. Chat may be unavailable for a minute.',
  });
}

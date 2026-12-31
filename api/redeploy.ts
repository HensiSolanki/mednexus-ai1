import { triggerApiRedeploy } from '../lib/redeploy';

type VercelReq = {
  method?: string;
};

type VercelRes = {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
};

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ message: 'Method not allowed.' });
    return;
  }

  const result = await triggerApiRedeploy();
  if (result.ok === false) {
    res.status(result.status).json({ message: result.message });
    return;
  }

  res.status(200).json({ message: result.message });
}

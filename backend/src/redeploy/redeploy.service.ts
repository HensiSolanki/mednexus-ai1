import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const COOLDOWN_MS = 60_000;

export type RedeployResult =
  | { ok: true; message: string }
  | { ok: false; status: number; message: string };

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

@Injectable()
export class RedeployService {
  private lastAcceptedAt = 0;

  constructor(private readonly config: ConfigService) {}

  async trigger(now = Date.now()): Promise<RedeployResult> {
    const trimmed = (this.config.get<string>('RENDER_DEPLOY_HOOK_URL') ?? '').trim();
    if (!trimmed) {
      return {
        ok: false,
        status: 503,
        message: 'API redeploy is not configured.',
      };
    }

    if (!isRenderDeployHook(trimmed)) {
      return {
        ok: false,
        status: 500,
        message: 'RENDER_DEPLOY_HOOK_URL is not a Render deploy hook.',
      };
    }

    if (now - this.lastAcceptedAt < COOLDOWN_MS) {
      return {
        ok: false,
        status: 429,
        message: 'A redeploy was just requested. Wait a minute and try again.',
      };
    }

    let response: Response;
    try {
      response = await fetch(trimmed, { method: 'POST' });
    } catch {
      return {
        ok: false,
        status: 502,
        message: 'Could not reach Render to start the redeploy.',
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        status: 502,
        message: 'Render rejected the redeploy request.',
      };
    }

    this.lastAcceptedAt = now;
    return {
      ok: true,
      message:
        'Render accepted the API redeploy. Chat may be unavailable for a minute.',
    };
  }
}

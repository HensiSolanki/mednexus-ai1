import React, { useCallback, useEffect, useState } from 'react';
import { checkApiHealth } from '../services/apiHealth';

type ApiStatus = 'checking' | 'online' | 'waking' | 'offline';
type RedeployStatus = 'idle' | 'working' | 'done' | 'error';

export const ApiControls: React.FC = () => {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking');
  const [redeployStatus, setRedeployStatus] = useState<RedeployStatus>('idle');
  const [message, setMessage] = useState<string | null>(null);

  const refreshHealth = useCallback(async (timeoutMs = 8000) => {
    const ok = await checkApiHealth(timeoutMs);
    setApiStatus(ok ? 'online' : 'offline');
    return ok;
  }, []);

  useEffect(() => {
    void refreshHealth();
    const id = window.setInterval(() => {
      void refreshHealth();
    }, 30000);
    return () => window.clearInterval(id);
  }, [refreshHealth]);

  const wakeApi = async () => {
    setApiStatus('waking');
    setMessage('Waking the API. This can take up to a minute on Render free.');
    const ok = await refreshHealth(90000);
    setMessage(ok ? 'API is online.' : 'API did not respond. Try Redeploy API.');
  };

  const redeploy = async () => {
    const confirmed = window.confirm(
      'Redeploy the API on Render? Chat may be unavailable while the new container starts.',
    );
    if (!confirmed) return;

    setRedeployStatus('working');
    setMessage(null);

    try {
      const response = await fetch('/api/redeploy', { method: 'POST' });
      let body: unknown = null;
      try {
        body = await response.json();
      } catch {
        body = null;
      }
      const text =
        body &&
        typeof body === 'object' &&
        typeof (body as { message?: unknown }).message === 'string'
          ? (body as { message: string }).message
          : null;

      if (!response.ok) {
        setRedeployStatus('error');
        setMessage(text ?? 'Could not start the API redeploy.');
        return;
      }

      setRedeployStatus('done');
      setApiStatus('waking');
      setMessage(
        text ??
          'Render accepted the API redeploy. Chat may be unavailable for a minute.',
      );
      window.setTimeout(() => {
        void refreshHealth(90000);
      }, 15000);
    } catch {
      setRedeployStatus('error');
      setMessage('Could not start the API redeploy.');
    }
  };

  const statusLabel =
    apiStatus === 'online'
      ? 'API online'
      : apiStatus === 'waking'
        ? 'API waking'
        : apiStatus === 'checking'
          ? 'API checking'
          : 'API offline';

  const statusColor =
    apiStatus === 'online'
      ? 'bg-green-500'
      : apiStatus === 'offline'
        ? 'bg-red-500'
        : 'bg-yellow-400';

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-full bg-dark-800 border border-med-900/50">
          <span className={`w-1.5 h-1.5 rounded-full ${statusColor}`}></span>
          <span className="text-[10px] text-slate-300 font-mono uppercase tracking-wider">
            {statusLabel}
          </span>
        </div>
        {apiStatus !== 'online' && (
          <button
            type="button"
            onClick={() => void wakeApi()}
            disabled={apiStatus === 'waking' || apiStatus === 'checking'}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-med-700/60 text-med-200 hover:bg-med-900/40 disabled:opacity-50"
          >
            {apiStatus === 'waking' ? 'Waking API…' : 'Wake API'}
          </button>
        )}
        <button
          type="button"
          onClick={() => void redeploy()}
          disabled={redeployStatus === 'working'}
          className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-600 text-slate-200 hover:bg-dark-800 disabled:opacity-50"
        >
          {redeployStatus === 'working' ? 'Redeploying API…' : 'Redeploy API'}
        </button>
      </div>
      {message ? (
        <p
          className={`max-w-xs text-[11px] text-right ${
            redeployStatus === 'error' || apiStatus === 'offline'
              ? 'text-red-400'
              : 'text-slate-400'
          }`}
          role={redeployStatus === 'error' ? 'alert' : 'status'}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
};

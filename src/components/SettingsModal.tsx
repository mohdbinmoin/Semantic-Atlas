import { useState } from 'react';
import { KeyRound, ShieldCheck, X } from 'lucide-react';
import type {
  ApiStatusResponse,
  PointSizeMode,
  ProjectionMode,
} from '../types/atlas';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  showEdges: boolean;
  onToggleEdges: () => void;
  projectionMode: ProjectionMode;
  onChangeProjectionMode: (mode: ProjectionMode) => void;
  pointSizeMode: PointSizeMode;
  onChangePointSizeMode: (mode: PointSizeMode) => void;
  apiStatus: ApiStatusResponse | null;
  onRefreshStatus: () => void;
}

export function SettingsModal({
  open,
  onClose,
  reducedMotion,
  onToggleReducedMotion,
  showEdges,
  onToggleEdges,
  projectionMode,
  onChangeProjectionMode,
  pointSizeMode,
  onChangePointSizeMode,
  apiStatus,
  onRefreshStatus,
}: SettingsModalProps) {
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [adminMsg, setAdminMsg] = useState<string | null>(null);
  const [apiUrlInput, setApiUrlInput] = useState(apiStatus?.apiUrl || '');
  const [modelIdInput, setModelIdInput] = useState(apiStatus?.modelId || '');

  if (!open) return null;

  const handleAdminClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    const endpoint = apiStatus?.adminConfigured ? '/api/admin/login' : '/api/admin/claim';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAdminMsg(json.error || 'Authentication failed.');
        return;
      }
      setAdminToken(json.token);
      setPasscodeInput('');
      setApiUrlInput(apiStatus?.apiUrl || '');
      setModelIdInput(apiStatus?.modelId || '');
      setAdminMsg(
        json.claimed
          ? 'Admin passcode claimed for this server session.'
          : 'Admin session unlocked.',
      );
      onRefreshStatus();
    } catch {
      setAdminMsg('Network error contacting admin endpoint.');
    }
  };

  const handleUpdateConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setAdminMsg(null);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ apiUrl: apiUrlInput, modelId: modelIdInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAdminMsg(json.error || 'Failed to update configuration.');
        return;
      }
      setAdminMsg(`Updated runtime model config (${json.modelId}).`);
      onRefreshStatus();
    } catch {
      setAdminMsg('Network error updating runtime config.');
    }
  };

  const handleClearCache = async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/clear-cache', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      setAdminMsg('Server embedding cache cleared.');
      onRefreshStatus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Visualization and API settings"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-md border border-white/15 bg-[#0A0D14] p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 className="font-display text-2xl font-semibold text-slate-50">
            Observatory Settings & API Status
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 rounded text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visualization Preferences */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-200">
            Visualization Controls
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <button
              type="button"
              onClick={onToggleReducedMotion}
              className="flex items-center justify-between px-4 py-3 rounded-md border border-white/15 bg-[#0D1017] text-left cursor-pointer"
            >
              <span className="text-slate-200">Reduced Motion</span>
              <span className="font-mono text-[#E5A93C] font-semibold">
                {reducedMotion ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleEdges}
              className="flex items-center justify-between px-4 py-3 rounded-md border border-white/15 bg-[#0D1017] text-left cursor-pointer"
            >
              <span className="text-slate-200">Constellation Lines</span>
              <span className="font-mono text-[#60A5FA] font-semibold">
                {showEdges ? 'On' : 'Off'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label htmlFor="settings-proj" className="block text-slate-400 mb-1.5">
                3D Projection Pipeline
              </label>
              <select
                id="settings-proj"
                value={projectionMode}
                onChange={(e) => onChangeProjectionMode(e.target.value as ProjectionMode)}
                className="w-full rounded-md border border-white/15 bg-[#0D1017] px-3.5 py-2.5 text-slate-100"
              >
                <option value="umap3d">UMAP 3D (Cosine Manifold)</option>
                <option value="pca3d">PCA 3D (Linear Variance)</option>
              </select>
            </div>

            <div>
              <label htmlFor="settings-size" className="block text-slate-400 mb-1.5">
                Star Scale Attribute
              </label>
              <select
                id="settings-size"
                value={pointSizeMode}
                onChange={(e) => onChangePointSizeMode(e.target.value as PointSizeMode)}
                className="w-full rounded-md border border-white/15 bg-[#0D1017] px-3.5 py-2.5 text-slate-100"
              >
                <option value="density">Local Semantic Density (k=5)</option>
                <option value="centrality">Origin Centrality</option>
                <option value="uniform">Uniform Size</option>
              </select>
            </div>
          </div>
        </div>

        {/* Keyboard Shortcuts */}
        <div className="space-y-3 pt-4 border-t border-white/10">
          <h3 className="text-sm font-semibold text-slate-200">Keyboard Shortcuts</h3>
          <div className="flex flex-wrap gap-6 text-sm text-slate-300">
            <div>
              <kbd className="px-2 py-0.5 rounded border border-white/15 bg-[#06070B] font-mono text-xs">
                /
              </kbd>{' '}
              Focus Search
            </div>
            <div>
              <kbd className="px-2 py-0.5 rounded border border-white/15 bg-[#06070B] font-mono text-xs">
                R
              </kbd>{' '}
              Reset Camera
            </div>
            <div>
              <kbd className="px-2 py-0.5 rounded border border-white/15 bg-[#06070B] font-mono text-xs">
                1–5
              </kbd>{' '}
              Switch Sections
            </div>
          </div>
        </div>

        {/* Server API Status & Admin Panel */}
        <div className="space-y-4 pt-4 border-t border-white/10">
          <h3 className="text-sm font-semibold text-slate-200">
            Param 2 Server Endpoint & Admin Configuration
          </h3>
          <dl className="divide-y divide-white/10 border-y border-white/10 text-sm font-mono">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-400">Server API Key</dt>
              <dd className={apiStatus?.apiConfigured ? 'text-emerald-400' : 'text-[#E5A93C]'}>
                {apiStatus?.apiConfigured ? 'Configured (Server Env)' : 'Not Set'}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-400">Model ID</dt>
              <dd className="text-slate-100">{apiStatus?.modelId}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-400">Cached Embeddings</dt>
              <dd className="text-slate-100">{apiStatus?.cacheEntries ?? 0}</dd>
            </div>
          </dl>

          {!adminToken ? (
            <form onSubmit={handleAdminClaimOrLogin} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder={
                  apiStatus?.adminConfigured
                    ? 'Enter admin passcode to unlock…'
                    : 'Set initial admin passcode (min 6 chars)…'
                }
                aria-label="Admin passcode"
                className="flex-1 rounded-md border border-white/15 bg-[#0D1017] px-3.5 py-2.5 text-sm text-slate-100"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-md border border-white/20 bg-[#0D1017] text-sm font-medium text-slate-100 hover:border-[#E5A93C] flex items-center justify-center gap-2 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                {apiStatus?.adminConfigured ? 'Unlock' : 'Claim Admin'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleUpdateConfig} className="space-y-4 pt-2 text-sm">
              <div className="flex items-center gap-2 text-emerald-400 font-medium">
                <ShieldCheck className="w-4 h-4" /> Admin Session Active
              </div>
              <div>
                <label htmlFor="admin-api-url" className="block text-slate-400 mb-1">
                  Param 2 API URL
                </label>
                <input
                  id="admin-api-url"
                  type="url"
                  value={apiUrlInput}
                  onChange={(e) => setApiUrlInput(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-[#0D1017] px-3 py-2 text-slate-100 font-mono"
                />
              </div>
              <div>
                <label htmlFor="admin-model-id" className="block text-slate-400 mb-1">
                  Model Identifier
                </label>
                <input
                  id="admin-model-id"
                  type="text"
                  value={modelIdInput}
                  onChange={(e) => setModelIdInput(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-[#0D1017] px-3 py-2 text-slate-100 font-mono"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#E5A93C] text-slate-950 font-semibold cursor-pointer"
                >
                  Save Runtime Config
                </button>
                <button
                  type="button"
                  onClick={handleClearCache}
                  className="px-4 py-2 rounded-md border border-white/15 text-slate-300 hover:text-white cursor-pointer"
                >
                  Clear Embedding Cache
                </button>
              </div>
            </form>
          )}

          {adminMsg && <p className="text-sm text-[#E5A93C]">{adminMsg}</p>}
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import RepoSelector from './RepoSelector';
import '../styles/settings.css';

interface Settings {
  user: { notifyViaGithub: boolean; available: boolean };
  repos: { id: number; name: string; orgId: number; enabled: boolean }[];
}

export default function SettingsForm() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/settings').then((r) => r.json()).then(setSettings);
  }, []);

  const update = async (body: Record<string, unknown>) => {
    setSaving(true);
    await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setSaving(false);
  };

  if (!settings) return <div>Loading settings...</div>;

  return (
    <div className="settings-form">
      <section>
        <h2>Availability</h2>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={settings.user.available}
            onChange={(e) => {
              setSettings({ ...settings, user: { ...settings.user, available: e.target.checked } });
              update({ available: e.target.checked });
            }}
          />
          <span>Available for review assignment</span>
        </label>
        <p className="hint">When unchecked, prq will skip you when assigning new reviews.</p>
      </section>

      <section>
        <h2>Notifications</h2>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={settings.user.notifyViaGithub}
            onChange={(e) => {
              setSettings({ ...settings, user: { ...settings.user, notifyViaGithub: e.target.checked } });
              update({ notifyViaGithub: e.target.checked });
            }}
          />
          <span>Request reviews on GitHub when assigned</span>
        </label>
        <p className="hint">When enabled, prq will use the GitHub API to formally request your review on assigned PRs. Requires additional GitHub permissions.</p>
      </section>

      <section>
        <h2>Watched Repositories</h2>
        <RepoSelector
          repos={settings.repos}
          onToggle={(repoId, enabled) => {
            setSettings({
              ...settings,
              repos: settings.repos.map((r) => r.id === repoId ? { ...r, enabled } : r),
            });
            update({ repoId, enabled });
          }}
        />
      </section>

      {saving && <div className="saving-indicator">Saving...</div>}
    </div>
  );
}

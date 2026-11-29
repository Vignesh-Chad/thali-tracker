import { useRef, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { exportData, importData, validateBackup, summarizeBackup, backupFileName } from '../storage/backup.js';
import { formatDayLabel, toISODate } from '../lib/date.js';

const LAST_EXPORT_KEY = 'thali.lastExport';
const readLast = () => {
  try {
    return localStorage.getItem(LAST_EXPORT_KEY);
  } catch {
    return null;
  }
};

/** Export everything as JSON, or import a backup (replace or merge). */
export default function BackupPanel() {
  const { storage } = useStore();
  const fileRef = useRef(null);
  const [lastExport, setLastExport] = useState(readLast);
  const [pending, setPending] = useState(null); // { backup, counts, fileName }
  const [mode, setMode] = useState('merge');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  async function doExport() {
    setBusy(true);
    try {
      const backup = await exportData(storage);
      const blob = new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = backupFileName();
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      const d = toISODate(new Date());
      try {
        localStorage.setItem(LAST_EXPORT_KEY, d);
      } catch {
        /* storage blocked: the reminder just won't remember */
      }
      setLastExport(d);
      const c = summarizeBackup(backup);
      setMsg({ ok: true, text: `Exported ${c.entries} food entries, ${c.customFoods} custom foods, ${c.favourites} favourites.` });
    } catch (e) {
      setMsg({ ok: false, text: `Export failed: ${e.message}` });
    } finally {
      setBusy(false);
    }
  }

  async function chooseFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMsg(null);
    try {
      const backup = JSON.parse(await file.text());
      const errors = validateBackup(backup);
      if (errors.length) return setMsg({ ok: false, text: `Can’t import “${file.name}”: ${errors.join(' ')}` });
      setPending({ backup, counts: summarizeBackup(backup), fileName: file.name });
    } catch {
      setMsg({ ok: false, text: `“${file.name}” isn’t valid JSON.` });
    }
  }

  async function doImport() {
    if (mode === 'replace' && !window.confirm('Replace ALL data in this browser with the backup? This cannot be undone.')) return;
    setBusy(true);
    try {
      await importData(storage, pending.backup, mode);
      setMsg({ ok: true, text: 'Imported. Reloading…' });
      setTimeout(() => window.location.reload(), 600);
    } catch (e) {
      setMsg({ ok: false, text: `Import failed, nothing was changed: ${e.message}` });
      setBusy(false);
    }
  }

  return (
    <section className="card form">
      <h2>Backup</h2>
      <p className="hint">
        Your data lives only in this browser. Export a JSON file now and then (e.g. to Google Drive or WhatsApp-to-self).{' '}
        {lastExport ? `Last export: ${formatDayLabel(lastExport)}.` : 'No export yet from this browser.'}
      </p>
      <div className="form-actions start">
        <button type="button" className="btn btn-primary" onClick={doExport} disabled={busy}>
          Export JSON
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()} disabled={busy}>
          Import…
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={chooseFile} />
      </div>

      {pending && (
        <div className="import-box">
          <p>
            <strong>{pending.fileName}</strong>
            <br />
            {pending.counts.entries} entries · {pending.counts.customFoods} custom foods · {pending.counts.libraryOverrides} edited foods ·{' '}
            {pending.counts.favourites} favourites · {pending.counts.corrections} corrections · {pending.counts.targets} target changes
            {pending.backup.exportedAt && ` · exported ${new Date(pending.backup.exportedAt).toLocaleDateString('en-IN')}`}
          </p>
          <fieldset className="field">
            <legend>How to import</legend>
            <label className="check">
              <input type="radio" name="importMode" checked={mode === 'merge'} onChange={() => setMode('merge')} />
              <span>
                <strong>Merge</strong>: add to what’s here (same items are updated)
              </span>
            </label>
            <label className="check">
              <input type="radio" name="importMode" checked={mode === 'replace'} onChange={() => setMode('replace')} />
              <span>
                <strong>Replace</strong>: delete everything here first
              </span>
            </label>
          </fieldset>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setPending(null)} disabled={busy}>
              Cancel
            </button>
            <button type="button" className={`btn ${mode === 'replace' ? 'btn-danger' : 'btn-primary'}`} onClick={doImport} disabled={busy}>
              {mode === 'replace' ? 'Replace my data' : 'Merge'}
            </button>
          </div>
        </div>
      )}

      {msg && (
        <p className={msg.ok ? 'form-ok' : 'form-error'} role={msg.ok ? 'status' : 'alert'}>
          {msg.text}
        </p>
      )}
    </section>
  );
}

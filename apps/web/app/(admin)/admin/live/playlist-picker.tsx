'use client';

import { useEffect, useState } from 'react';
import { ListVideo, RefreshCw } from 'lucide-react';
import { liveCopy } from '@ayman/contracts/copy/live';
import type { LivePlaylists } from '@ayman/contracts/live';
import { listPlaylistsAction } from './actions';

const p = liveCopy.admin.playlist;

/**
 * «قائمة التشغيل» — the channel's own playlists, read when the picker first
 * shows (1 quota unit, then ten minutes from the API's cache). A playlist the
 * broadcast is already in but YouTube no longer lists (deleted in the studio)
 * still shows, by id, so the select never silently reads «none».
 */
export function PlaylistPicker({ value, onChange }: { value: string | null; onChange: (next: string | null) => void }) {
  const [list, setList] = useState<LivePlaylists['items'] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Starts true: the first read is already on its way from the effect below.
  const [loading, setLoading] = useState(true);

  const apply = (result: Awaited<ReturnType<typeof listPlaylistsAction>>) => {
    setLoading(false);
    if (result.ok) setList(result.data.items);
    else setError(result.message);
  };

  const load = async (fresh: boolean) => {
    setLoading(true);
    setError(null);
    apply(await listPlaylistsAction(fresh));
  };

  useEffect(() => {
    let alive = true;
    void listPlaylistsAction(false).then((result) => {
      if (alive) apply(result);
    });
    return () => {
      alive = false;
    };
  }, []);

  const items = list ?? [];
  const missing = value !== null && !items.some((item) => item.id === value);

  return (
    <label className="live-field">
      <span className="live-field__label">
        <ListVideo className="size-4" aria-hidden="true" />
        {p.label}
      </span>
      <div className="live-row">
        <select
          className="live-input"
          value={value ?? ''}
          disabled={loading && list === null}
          onChange={(event) => onChange(event.target.value || null)}
        >
          <option value="">{list === null && loading ? p.loading : p.none}</option>
          {missing ? <option value={value}>{value}</option> : null}
          {items.map((item) => (
            <option key={item.id} value={item.id}>{item.title}</option>
          ))}
        </select>
        <button type="button" className="live-icon-btn" onClick={() => void load(true)} disabled={loading} aria-label={p.reload}>
          <RefreshCw className="size-4" aria-hidden="true" />
        </button>
      </div>
      {list !== null && items.length === 0 ? <small className="live-muted live-small">{p.empty}</small> : null}
      {error ? <small className="live-note live-note--err">{error}</small> : <small className="live-muted live-small">{p.hint}</small>}
    </label>
  );
}

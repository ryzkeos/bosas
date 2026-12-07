import { useState } from 'react';
import { use_auth } from '../context/auth_context';
import { use_catalog } from '../context/catalog_context';
import { api, error_message } from '../lib/api';
import { Button } from './button';
import { SelectField, TextField } from './fields';
import { Icon } from './icons';
import { Modal } from './modal';

interface RequestSongModalProps {
  initial_key?: string;
  onClose: () => void;
  onSent: () => void;
}

export function RequestSongModal({ initial_key, onClose, onSent }: RequestSongModalProps) {
  const { user } = use_auth();
  const { catalog } = use_catalog();
  const options = catalog.map((song) => ({ value: song.key, label: `${song.title} - ${song.artist}` }));
  const [song_key, set_song_key] = useState(initial_key ?? options[0]?.value ?? '');
  const [singer, set_singer] = useState(user?.name ?? '');
  const [error, set_error] = useState<{ singer?: string; form?: string }>({});
  const [busy, set_busy] = useState(false);

  const submit = async () => {
    const song = catalog.find((item) => item.key === song_key);
    if (!song) return;
    if (!singer.trim()) {
      set_error({ singer: 'Enter The Singer Name' });
      return;
    }
    set_busy(true);
    try {
      await api.request_song({ title: song.title, artist: song.artist, genre: song.genre, singer: singer.trim() });
      onSent();
    } catch (failure) {
      set_error({ form: error_message(failure) });
      set_busy(false);
    }
  };

  return (
    <Modal
      title="Request A Song"
      size="small"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" icon="check" onClick={() => void submit()} loading={busy} loading_label="Sending...">
            Send Request
          </Button>
        </>
      }
    >
      <div className="form_grid">
        {error.form ? (
          <p className="form_error" role="alert">
            <Icon name="alert" size={16} />
            {error.form}
          </p>
        ) : null}
        <SelectField name="song" label="Song" value={song_key} options={options} onChange={set_song_key} hint="An Admin Reviews Every Request" />
        <TextField name="singer" label="Singer" value={singer} onChange={(value) => { set_singer(value); set_error({}); }} error={error.singer} max_length={40} />
      </div>
    </Modal>
  );
}

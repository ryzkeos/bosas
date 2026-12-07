import { useState } from 'react';
import { api, error_message } from '../../lib/api';
import { genre_options } from '../../lib/catalog';
import type { Genre } from '../../lib/types';
import { Button } from '../button';
import { SelectField, TextField } from '../fields';
import { Icon } from '../icons';
import { Modal } from '../modal';

type Errors = { title?: string; artist?: string; form?: string };

export function SongModal({ onClose, onSaved }: { onClose: () => void; onSaved: (message: string) => void }) {
  const [form, set_form] = useState({ title: '', artist: '', genre: 'pop' as Genre });
  const [errors, set_errors] = useState<Errors>({});
  const [busy, set_busy] = useState(false);

  const change = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    set_form((current) => ({ ...current, [key]: value }));
    set_errors((current) => ({ ...current, [key]: undefined, form: undefined }));
  };

  const submit = async () => {
    const next: Errors = {};
    if (!form.title.trim()) next.title = 'Song Title Is Required';
    if (!form.artist.trim()) next.artist = 'Artist Is Required';
    set_errors(next);
    if (Object.keys(next).length > 0) return;
    set_busy(true);
    try {
      await api.add_catalog_song({ title: form.title.trim(), artist: form.artist.trim(), genre: form.genre });
      onSaved('Song Added');
    } catch (error) {
      set_errors({ form: error_message(error) });
      set_busy(false);
    }
  };

  return (
    <Modal
      title="Add Song"
      onClose={onClose}
      size="small"
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" icon="check" onClick={() => void submit()} loading={busy} loading_label="Adding...">
            Add
          </Button>
        </>
      }
    >
      <div className="form_grid">
        {errors.form ? (
          <p className="form_error" role="alert">
            <Icon name="alert" size={16} />
            {errors.form}
          </p>
        ) : null}
        <TextField name="title" label="Song Title" value={form.title} onChange={(value) => change('title', value)} error={errors.title} max_length={80} />
        <TextField name="artist" label="Artist" value={form.artist} onChange={(value) => change('artist', value)} error={errors.artist} max_length={60} />
        <SelectField name="genre" label="Genre" value={form.genre} options={genre_options} onChange={(value) => change('genre', value)} />
      </div>
    </Modal>
  );
}

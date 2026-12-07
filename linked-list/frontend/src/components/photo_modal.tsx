import { useRef, useState, type ChangeEvent } from 'react';
import { use_auth } from '../context/auth_context';
import { api, avatar_url, error_message } from '../lib/api';
import { photo_types, square_photo } from '../lib/image';
import type { User } from '../lib/types';
import { Avatar } from './avatar';
import { Button } from './button';
import { Icon } from './icons';
import { Modal } from './modal';

interface PhotoModalProps {
  user: User;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function PhotoModal({ user, onClose, onSaved }: PhotoModalProps) {
  const { update_user } = use_auth();
  const input = useRef<HTMLInputElement>(null);
  const [preview, set_preview] = useState<string | null>(null);
  const [error, set_error] = useState('');
  const [busy, set_busy] = useState<'save' | 'remove' | null>(null);
  const has_photo = Boolean(user.avatar_updated_at);

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      set_preview(await square_photo(file));
      set_error('');
    } catch (failure) {
      set_error(failure instanceof Error ? failure.message : 'That Picture Could Not Be Used');
    }
  };

  const save = async () => {
    if (!preview) return;
    set_busy('save');
    try {
      update_user((await api.upload_avatar(preview)).user);
      onSaved('Profile Photo Updated');
    } catch (failure) {
      set_error(error_message(failure));
      set_busy(null);
    }
  };

  const remove = async () => {
    set_busy('remove');
    try {
      update_user((await api.remove_avatar()).user);
      onSaved('Profile Photo Removed');
    } catch (failure) {
      set_error(error_message(failure));
      set_busy(null);
    }
  };

  return (
    <Modal
      title="Profile Photo"
      size="small"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={busy !== null}>
            Cancel
          </Button>
          <Button variant="primary" icon="check" onClick={() => void save()} disabled={!preview || busy !== null} loading={busy === 'save'} loading_label="Saving...">
            Save Photo
          </Button>
        </>
      }
    >
      <div className="photo_editor">
        {error ? (
          <p className="form_error" role="alert">
            <Icon name="alert" size={16} />
            {error}
          </p>
        ) : null}
        <Avatar name={user.name} src={preview ?? avatar_url(user)} size="large" />
        <input ref={input} type="file" accept={photo_types} className="visually_hidden" onChange={(event) => void pick(event)} tabIndex={-1} aria-label="Choose A Picture" />
        <div className="photo_actions">
          <Button icon="plus" onClick={() => input.current?.click()} disabled={busy !== null}>
            Choose Picture
          </Button>
          {has_photo ? (
            <Button variant="danger" icon="trash" onClick={() => void remove()} disabled={busy !== null} loading={busy === 'remove'} loading_label="Removing...">
              Remove Photo
            </Button>
          ) : null}
        </div>
        <p className="panel_note">JPEG, PNG Or WebP. The Picture Is Cropped To A Square.</p>
      </div>
    </Modal>
  );
}

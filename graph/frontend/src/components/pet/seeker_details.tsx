import { useState, type FormEvent } from 'react';
import { Check, UserRound } from 'lucide-react';
import { Spinner } from '../ui/feedback';
import { TextField } from '../ui/field';
import { use_toast } from '../../context/toast_context';
import { error_message, http } from '../../lib/api';
import type { SeekerDetails as Details } from '../../lib/pet';
import type { Origin } from '../../lib/types';

interface SeekerDetailsProps {
  details: Details;
  saved: boolean;
  origin: Origin | null;
  signed_in: boolean;
  on_change: (details: Details) => void;
  on_saved: (details: Details) => void;
}

export function SeekerDetails({ details, saved, origin, signed_in, on_change, on_saved }: SeekerDetailsProps) {
  const toast = use_toast();
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [saving, set_saving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const next: Record<string, string> = {};
    if (details.name.trim().length < 2) next.name = 'Enter your name';
    if (details.phone.trim().length < 7) next.phone = 'Enter a valid contact number';
    if (details.address.trim().length < 3) next.address = 'Enter your address';
    set_errors(next);
    if (Object.keys(next).length > 0) return;
    set_saving(true);
    try {
      if (signed_in) {
        await http.patch('/auth/me', {
          name: details.name.trim(),
          phone: details.phone.trim(),
          address: details.address.trim(),
          coordinates: origin ? { lat: origin.lat, lng: origin.lng } : null,
        });
      }
      on_saved({ name: details.name.trim(), phone: details.phone.trim(), address: details.address.trim() });
      toast.success('Details saved');
    } catch (err) {
      toast.error(error_message(err));
    } finally {
      set_saving(false);
    }
  };

  const change = (key: keyof Details, value: string) => {
    set_errors(current => ({ ...current, [key]: '' }));
    on_change({ ...details, [key]: value });
  };

  return (
    <form className="pet-card" onSubmit={submit} noValidate aria-labelledby="seeker_title">
      <header className="pet-card-head">
        <span className="pet-card-icon" aria-hidden="true">
          <UserRound size={20} />
        </span>
        <div className="pet-card-title">
          <span className="pet-eyebrow">Step 1</span>
          <h2 id="seeker_title">Your details</h2>
        </div>
        {saved && (
          <span className="badge badge-success">
            <Check size={12} aria-hidden="true" />
            Saved
          </span>
        )}
      </header>
      <div className="pet-fields">
        <TextField label="Name" autoComplete="name" value={details.name} onChange={event => change('name', event.target.value)} error={errors.name} maxLength={80} />
        <TextField label="Contact number" type="tel" autoComplete="tel" value={details.phone} onChange={event => change('phone', event.target.value)} error={errors.phone} maxLength={30} />
        <TextField label="Address" autoComplete="street-address" value={details.address} onChange={event => change('address', event.target.value)} error={errors.address} maxLength={160} wrapper_class="span-all" />
      </div>
      <div className="pet-card-actions">
        <button type="submit" className="btn btn-outline" disabled={saving}>
          {saving && <Spinner label="Saving" />}
          {saving ? 'Saving' : 'Save details'}
        </button>
      </div>
    </form>
  );
}

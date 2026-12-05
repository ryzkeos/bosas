import { useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Plus, Store as StoreIcon, Trash2 } from 'lucide-react';
import { LocationPicker } from '../components/admin/location_picker';
import { use_load } from '../components/admin/use_load';
import { Spinner } from '../components/ui/feedback';
import { TextField } from '../components/ui/field';
import { Select } from '../components/ui/select';
import { use_auth } from '../context/auth_context';
import { use_toast } from '../context/toast_context';
import { ApiError, error_message, http } from '../lib/api';
import { use_document_title } from '../lib/hooks';
import type { Category, GraphStatus, User } from '../lib/types';

interface SellItem {
  id: string;
  category_id: string;
  name: string;
  brand: string;
  size_label: string;
  price: string;
  quantity: string;
}

const new_row = (category_id: string): SellItem => ({ id: Math.random().toString(36).slice(2, 10), category_id, name: '', brand: '', size_label: '', price: '', quantity: '' });
const DEFAULT_CENTER: [number, number] = [14.6, 121.0];

export function SellPage() {
  use_document_title('Sell Pet Gear');
  const toast = use_toast();
  const { user, set_user } = use_auth();
  const categories = use_load(signal => http.get<{ data: Category[] }>('/categories', signal), []);
  const category_list = categories.data?.data ?? [];
  const [form, set_form] = useState({ name: '', phone: '', email: '', password: '', address: '', business: '' });
  const [point, set_point] = useState<{ lat: number; lng: number } | null>(null);
  const [rows, set_rows] = useState<SellItem[]>([]);
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [saving, set_saving] = useState(false);
  const [center, set_center] = useState<[number, number]>(DEFAULT_CENTER);

  useEffect(() => {
    http
      .get<GraphStatus>('/graph/status')
      .then(status => status.bbox && set_center([(status.bbox.south + status.bbox.north) / 2, (status.bbox.west + status.bbox.east) / 2]))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (rows.length === 0 && category_list.length > 0) set_rows([new_row(category_list[0].id)]);
  }, [category_list, rows.length]);

  const field = (key: keyof typeof form, value: string) => {
    set_form(current => ({ ...current, [key]: value }));
    set_errors(current => ({ ...current, [key]: '' }));
  };
  const update_row = (id: string, patch: Partial<SellItem>) => set_rows(current => current.map(row => (row.id === id ? { ...row, ...patch } : row)));
  const options = category_list.map(category => ({ value: category.id, label: category.name }));

  if (user?.role === 'seller') return <Navigate to="/seller" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = 'Enter your name';
    if (form.phone.trim().length < 7) next.phone = 'Enter a valid contact number';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email address';
    if (form.password.length < 8) next.password = 'Use at least 8 characters';
    if (form.address.trim().length < 3) next.address = 'Enter your address';
    if (form.business.trim().length < 2) next.business = 'Enter your business name';
    if (!point) next.location = 'Pin your location on the map';
    const filled = rows.filter(row => row.name.trim() || row.price.trim() || row.quantity.trim());
    for (const row of filled) {
      if (row.name.trim().length < 2) next[`${row.id}.name`] = 'Enter an item';
      const price = Number(row.price);
      if (row.price.trim() === '' || Number.isNaN(price) || price < 0) next[`${row.id}.price`] = 'Enter a price';
      const quantity = Number(row.quantity);
      if (row.quantity.trim() === '' || !Number.isInteger(quantity) || quantity < 0) next[`${row.id}.quantity`] = 'Whole number';
    }
    set_errors(next);
    if (Object.keys(next).length > 0) return;

    set_saving(true);
    try {
      const result = await http.post<{ user: User }>('/auth/register-seller', {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.phone.trim(),
        address: form.address.trim(),
        businessName: form.business.trim(),
        coordinates: point,
        items: filled.map(row => ({
          categoryId: row.category_id,
          name: row.name.trim(),
          brand: row.brand.trim() || null,
          sizeLabel: row.size_label.trim() || null,
          price: Number(row.price),
          quantity: Number(row.quantity),
        })),
      });
      set_user(result.user);
      toast.success('Your business is live');
    } catch (err) {
      if (err instanceof ApiError && err.details) set_errors(err.details);
      else toast.error(error_message(err));
    } finally {
      set_saving(false);
    }
  };

  return (
    <div className="container sell-page">
      <div className="pet-intro">
        <span className="pet-intro-icon" aria-hidden="true">
          <StoreIcon size={26} />
        </span>
        <div>
          <h1>Sell Pet Gear</h1>
          <p className="page-subtitle">Register your business and list the items buyers can find.</p>
        </div>
      </div>
      <form className="sell-form" onSubmit={submit} noValidate>
        <section className="pet-card" aria-labelledby="owner_title">
          <h2 id="owner_title">Your Details</h2>
          <div className="pet-fields">
            <TextField label="Name" autoComplete="name" value={form.name} onChange={event => field('name', event.target.value)} error={errors.name} maxLength={80} />
            <TextField label="Contact Number" type="tel" autoComplete="tel" value={form.phone} onChange={event => field('phone', event.target.value)} error={errors.phone} maxLength={30} />
            <TextField label="Email" type="email" autoComplete="email" value={form.email} onChange={event => field('email', event.target.value)} error={errors.email} maxLength={160} />
            <TextField label="Password" type="password" autoComplete="new-password" value={form.password} onChange={event => field('password', event.target.value)} error={errors.password} maxLength={100} />
            <TextField label="Address" autoComplete="street-address" value={form.address} onChange={event => field('address', event.target.value)} error={errors.address} maxLength={160} wrapper_class="span-all" />
            <TextField label="Business Name" value={form.business} onChange={event => field('business', event.target.value)} error={errors.business} maxLength={120} wrapper_class="span-all" />
          </div>
        </section>

        <section className="pet-card" aria-labelledby="pin_title">
          <h2 id="pin_title">Pin Location</h2>
          <LocationPicker lat={point?.lat ?? null} lng={point?.lng ?? null} center={center} on_change={(lat, lng) => { set_point({ lat, lng }); set_errors(current => ({ ...current, location: '' })); }} />
          {errors.location && (
            <p className="field-error" role="alert">
              {errors.location}
            </p>
          )}
        </section>

        <section className="pet-card" aria-labelledby="items_title">
          <header className="pet-card-head">
            <h2 id="items_title">Items For Sale</h2>
            <span className="pet-card-count">{rows.length} Listed</span>
          </header>
          <ul className="sell-rows">
            {rows.map((row, index) => (
              <li key={row.id} className="sell-row">
                <Select label="Category" value={row.category_id} options={options} on_change={value => update_row(row.id, { category_id: value })} />
                <TextField label="Item" value={row.name} onChange={event => update_row(row.id, { name: event.target.value })} error={errors[`${row.id}.name`] || errors[`items.${index}.name`]} maxLength={120} />
                <TextField label="Brand" value={row.brand} onChange={event => update_row(row.id, { brand: event.target.value })} maxLength={80} />
                <TextField label="Size" value={row.size_label} onChange={event => update_row(row.id, { size_label: event.target.value })} maxLength={60} />
                <TextField label="Price" type="number" inputMode="decimal" min="0" step="any" value={row.price} onChange={event => update_row(row.id, { price: event.target.value })} error={errors[`${row.id}.price`]} />
                <TextField label="Quantity" type="number" inputMode="numeric" min="0" step="1" value={row.quantity} onChange={event => update_row(row.id, { quantity: event.target.value })} error={errors[`${row.id}.quantity`]} />
                <button type="button" className="icon-btn sell-remove" aria-label={`Remove Item ${index + 1}`} onClick={() => set_rows(current => (current.length > 1 ? current.filter(entry => entry.id !== row.id) : current))}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <div className="pet-card-actions pet-card-actions-split">
            <button type="button" className="btn btn-outline" disabled={rows.length >= 60 || category_list.length === 0} onClick={() => set_rows(current => [...current, new_row(category_list[0].id)])}>
              <Plus size={18} aria-hidden="true" />
              Add Item
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving && <Spinner label="Saving" />}
              {saving ? 'Saving' : 'Save And Go Live'}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}

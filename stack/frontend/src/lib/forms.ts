import type { Payload } from './api';
import { parse_whole_number } from './format';
import type { Category, Inclusion, Theme } from './types';

export type FieldType = 'text' | 'textarea' | 'url' | 'number' | 'select' | 'image';

export interface SelectOption {
  value: string;
  label: string;
}

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  max_length?: number;
  rows?: number;
  options?: SelectOption[];
}

export type FormValues = Record<string, string>;

export const category_fields: FieldDef[] = [
  { name: 'name', label: 'Category Name', type: 'text', required: true, max_length: 80 },
  { name: 'description', label: 'Description', type: 'textarea', max_length: 1000, rows: 4 },
  { name: 'image_url', label: 'Image', type: 'image' },
];

export const category_initial = (category: Category | null): FormValues => ({
  name: category?.name ?? '',
  description: category?.description ?? '',
  image_url: category?.image_url ?? '',
});

export const category_payload = (values: FormValues): Payload => ({
  name: values.name,
  description: values.description,
  image_url: values.image_url,
});

export const theme_fields: FieldDef[] = [
  { name: 'name', label: 'Theme Name', type: 'text', required: true, max_length: 120 },
  { name: 'description', label: 'Description', type: 'textarea', max_length: 4000, rows: 4 },
  { name: 'image_url', label: 'Theme Image', type: 'image' },
];

export const theme_initial = (theme: Theme | null): FormValues => ({
  name: theme?.name ?? '',
  description: theme?.description ?? '',
  image_url: theme?.image_url ?? '',
});

export const theme_payload = (values: FormValues, category_id: string): Payload => ({
  category_id,
  name: values.name,
  description: values.description,
  image_url: values.image_url,
});

export function inclusion_fields(themes: { id: string; name: string }[]): FieldDef[] {
  return [
    { name: 'name', label: 'Inclusion Name', type: 'text', required: true, max_length: 160 },
    { name: 'theme_id', label: 'Theme', type: 'select', options: themes.map((theme) => ({ value: theme.id, label: theme.name })) },
    { name: 'unit', label: 'Unit (pc, set, head, hr)', type: 'text', max_length: 20 },
    { name: 'price_php', label: 'Price per Unit (PHP)', type: 'number', required: true, max_length: 8 },
    { name: 'description', label: 'Description', type: 'textarea', max_length: 4000, rows: 3 },
    { name: 'image_url', label: 'Photo', type: 'image' },
  ];
}

export const inclusion_initial = (inclusion: Inclusion | null, theme_id: string): FormValues => ({
  name: inclusion?.name ?? '',
  theme_id: inclusion?.theme_id ?? theme_id,
  unit: inclusion?.unit ?? 'pc',
  price_php: inclusion ? String(inclusion.price_php) : '',
  description: inclusion?.description ?? '',
  image_url: inclusion?.image_url ?? '',
});

export const inclusion_payload = (values: FormValues): Payload => ({
  theme_id: values.theme_id,
  name: values.name,
  unit: values.unit,
  price_php: parse_whole_number(values.price_php ?? '', 'price'),
  description: values.description,
  image_url: values.image_url,
});

import { Bed, Bird, Bone, Dog, Fish, Package, PawPrint, Scissors, Shirt, Store, ShoppingBasket, ShoppingCart, Utensils, Warehouse, type LucideProps } from 'lucide-react';
import type { ComponentType } from 'react';

const CATEGORY_ICONS: Record<string, ComponentType<LucideProps>> = {
  collar: Dog,
  bed: Bed,
  toy: Bone,
  bowl: Utensils,
  carrier: Package,
  grooming: Scissors,
  clothing: Shirt,
  fish: Fish,
  bird: Bird,
  paw: PawPrint,
};

export function CategoryIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = CATEGORY_ICONS[name] ?? PawPrint;
  return <Icon size={size} aria-hidden="true" />;
}

export const CATEGORY_ICON_NAMES = Object.keys(CATEGORY_ICONS);

const TYPE_ICONS: Record<string, ComponentType<LucideProps>> = {
  pet_shop: PawPrint,
  pet_supply: ShoppingCart,
  general: Store,
  boutique: Shirt,
  wholesale: Warehouse,
  aquarium: Fish,
};

export function StoreTypeIcon({ type, size = 18 }: { type: string; size?: number }) {
  const Icon = TYPE_ICONS[type] ?? ShoppingBasket;
  return <Icon size={size} aria-hidden="true" />;
}

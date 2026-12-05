export interface CategorySeed {
  slug: string;
  name: string;
  icon: string;
}

export interface ProductTemplate {
  name: string;
  size: string;
  min: number;
  max: number;
  tags: string[];
}

export const CATEGORIES: CategorySeed[] = [
  { slug: 'collars_leashes', name: 'Collars and Leashes', icon: 'collar' },
  { slug: 'beds_blankets', name: 'Beds and Blankets', icon: 'bed' },
  { slug: 'toys', name: 'Toys', icon: 'toy' },
  { slug: 'bowls_feeders', name: 'Bowls and Feeders', icon: 'bowl' },
  { slug: 'carriers_crates', name: 'Carriers and Crates', icon: 'carrier' },
  { slug: 'grooming', name: 'Grooming', icon: 'grooming' },
  { slug: 'clothing', name: 'Clothing', icon: 'clothing' },
  { slug: 'aquarium_cage', name: 'Aquarium and Cage Supplies', icon: 'fish' },
];

export const PRODUCTS: Record<string, ProductTemplate[]> = {
  collars_leashes: [
    { name: 'Nylon Dog Collar', size: 'Medium', min: 120, max: 260, tags: ['dog'] },
    { name: 'Retractable Dog Leash', size: '5 m', min: 280, max: 520, tags: ['dog'] },
    { name: 'Cat Collar With Bell', size: 'Small', min: 70, max: 160, tags: ['cat'] },
    { name: 'Harness and Leash Set', size: 'Medium', min: 320, max: 640, tags: ['dog'] },
    { name: 'Reflective Dog Collar', size: 'Large', min: 180, max: 340, tags: ['dog'] },
  ],
  beds_blankets: [
    { name: 'Plush Pet Bed', size: 'Medium', min: 450, max: 980, tags: ['dog', 'cat'] },
    { name: 'Cat Cave Bed', size: 'Small', min: 380, max: 780, tags: ['cat'] },
    { name: 'Orthopedic Dog Mattress', size: 'Large', min: 1200, max: 2400, tags: ['dog'] },
    { name: 'Pet Blanket', size: '80 x 60 cm', min: 150, max: 320, tags: ['dog', 'cat'] },
    { name: 'Cooling Mat', size: 'Medium', min: 280, max: 560, tags: ['dog', 'cat'] },
  ],
  toys: [
    { name: 'Rubber Chew Toy', size: 'Medium', min: 90, max: 220, tags: ['dog'] },
    { name: 'Catnip Mouse Toy', size: 'Pack of 3', min: 80, max: 190, tags: ['cat'] },
    { name: 'Squeaky Ball', size: 'Pack of 2', min: 70, max: 160, tags: ['dog'] },
    { name: 'Feather Wand', size: 'One size', min: 60, max: 150, tags: ['cat'] },
    { name: 'Rope Tug Toy', size: 'Large', min: 100, max: 240, tags: ['dog'] },
    { name: 'Bird Swing Toy', size: 'Small', min: 80, max: 180, tags: ['bird'] },
  ],
  bowls_feeders: [
    { name: 'Stainless Steel Bowl', size: 'Medium', min: 90, max: 220, tags: ['dog', 'cat'] },
    { name: 'Automatic Pet Feeder', size: '4 L', min: 1400, max: 2800, tags: ['dog', 'cat'] },
    { name: 'Slow Feeder Bowl', size: 'Medium', min: 150, max: 320, tags: ['dog'] },
    { name: 'Pet Water Fountain', size: '2 L', min: 650, max: 1400, tags: ['cat', 'dog'] },
    { name: 'Hamster Feeding Dish', size: 'Small', min: 40, max: 90, tags: ['small_pet'] },
  ],
  carriers_crates: [
    { name: 'Pet Carrier', size: 'Medium', min: 650, max: 1500, tags: ['dog', 'cat'] },
    { name: 'Foldable Dog Crate', size: 'Large', min: 1800, max: 3800, tags: ['dog'] },
    { name: 'Travel Backpack Carrier', size: 'Small', min: 900, max: 1900, tags: ['cat', 'dog'] },
    { name: 'Rabbit Hutch', size: 'Medium', min: 1600, max: 3200, tags: ['small_pet'] },
    { name: 'Bird Cage', size: 'Medium', min: 900, max: 2400, tags: ['bird'] },
  ],
  grooming: [
    { name: 'Pet Shampoo', size: '500 ml', min: 150, max: 340, tags: ['dog', 'cat'] },
    { name: 'Slicker Brush', size: 'One size', min: 120, max: 280, tags: ['dog', 'cat'] },
    { name: 'Nail Clipper', size: 'One size', min: 90, max: 220, tags: ['dog', 'cat'] },
    { name: 'Flea and Tick Comb', size: 'One size', min: 70, max: 160, tags: ['dog', 'cat'] },
    { name: 'Pet Toothbrush Set', size: 'Set of 2', min: 80, max: 180, tags: ['dog', 'cat'] },
  ],
  clothing: [
    { name: 'Dog Raincoat', size: 'Medium', min: 220, max: 480, tags: ['dog'] },
    { name: 'Pet Hoodie', size: 'Small', min: 180, max: 420, tags: ['dog', 'cat'] },
    { name: 'Dog Booties', size: 'Set of 4', min: 150, max: 340, tags: ['dog'] },
    { name: 'Cat Costume', size: 'Small', min: 120, max: 300, tags: ['cat'] },
  ],
  aquarium_cage: [
    { name: 'Aquarium Filter', size: '20 L', min: 350, max: 900, tags: ['fish'] },
    { name: 'Fish Tank Heater', size: '100 W', min: 380, max: 780, tags: ['fish'] },
    { name: 'Aquarium Decoration', size: 'Medium', min: 90, max: 260, tags: ['fish'] },
    { name: 'Hamster Wheel', size: 'Medium', min: 150, max: 340, tags: ['small_pet'] },
    { name: 'Bird Perch Set', size: 'Set of 3', min: 90, max: 210, tags: ['bird'] },
  ],
};

export const BRANDS = ['PetPals', 'Whiskers', 'Pawfect', 'FurFriend', 'Doggo', 'Kitty Co', 'AquaPlus', 'Local Maker'];

export const PET_TAGS = ['dog', 'cat', 'bird', 'fish', 'small_pet'];

export const STORE_TYPES = ['pet_shop', 'pet_supply', 'general', 'boutique', 'wholesale', 'aquarium'] as const;

export const TYPE_CATEGORIES: Record<string, { core: string[]; extra: string[] }> = {
  pet_shop: { core: ['collars_leashes', 'beds_blankets', 'toys', 'bowls_feeders'], extra: ['carriers_crates', 'grooming', 'clothing'] },
  pet_supply: { core: ['bowls_feeders', 'toys', 'grooming', 'collars_leashes', 'beds_blankets'], extra: ['carriers_crates', 'clothing', 'aquarium_cage'] },
  general: { core: ['toys', 'bowls_feeders', 'collars_leashes'], extra: ['grooming', 'beds_blankets'] },
  boutique: { core: ['clothing', 'collars_leashes', 'beds_blankets'], extra: ['toys', 'grooming'] },
  wholesale: { core: ['bowls_feeders', 'toys', 'carriers_crates', 'beds_blankets', 'grooming'], extra: ['collars_leashes', 'aquarium_cage'] },
  aquarium: { core: ['aquarium_cage'], extra: ['bowls_feeders', 'toys'] },
};

export const OSM_KIND_TO_TYPE: Record<string, string> = {
  pet: 'pet_shop',
  pet_grooming: 'pet_shop',
  aquarium: 'aquarium',
  frozen_food: 'pet_shop',
  supermarket: 'pet_supply',
  mall: 'pet_supply',
  department_store: 'pet_supply',
  convenience: 'general',
  variety_store: 'general',
  general: 'general',
  food: 'general',
  greengrocer: 'boutique',
  deli: 'pet_shop',
  butcher: 'boutique',
  seafood: 'aquarium',
  wholesale: 'wholesale',
  ice_cream: 'aquarium',
};

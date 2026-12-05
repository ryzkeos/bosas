import { randomUUID } from 'node:crypto';
import { transaction } from './database.js';
import { count_rows, insert_category, insert_inclusion, insert_theme } from './queries.js';

type Piece = [name: string, unit: string, price_php: number, description: string];

const common: Piece[] = [
  ['Stage Backdrop', 'set', 4500, 'Printed backdrop with a styled stage.'],
  ['Balloon Arch', 'pc', 3500, 'Arch in the theme colors, set up on site.'],
  ['Cake', 'pc', 2800, 'Two tier cake with a themed topper.'],
  ['Souvenirs', 'pc', 45, 'Packed giveaway for each guest.'],
  ['Catering', 'head', 380, 'Buffet meal with drinks, per guest.'],
  ['Host', 'set', 3500, 'Host with games for up to four hours.'],
];

const plans: { name: string; description: string; themes: { name: string; description: string; extra: Piece[] }[] }[] = [
  {
    name: 'Baptismal',
    description: 'Christening parties for babies and toddlers.',
    themes: [
      { name: 'Little Angel', description: 'Soft white and gold with cloud details.', extra: [['Angel Wings Photo Wall', 'set', 2200, 'Photo corner with oversized wings.']] },
      { name: 'Garden Blessing', description: 'Greenery, wood and pastel flowers.', extra: [['Flower Wall', 'set', 3800, 'Fresh looking floral wall.']] },
      { name: 'Royal Prince', description: 'Navy and gold with a crown motif.', extra: [['Crown Centerpieces', 'pc', 650, 'Table centerpiece for each table.']] },
      { name: 'Ocean Grace', description: 'Light blue waves and shells.', extra: [['Shell Table Setup', 'set', 1800, 'Guest table styling.']] },
    ],
  },
  {
    name: 'Birthday',
    description: 'Kids and adult birthday parties.',
    themes: [
      { name: 'Superhero', description: 'Bold colors and comic style signs.', extra: [['Mascot Visit', 'hr', 2500, 'Costumed character for one hour.']] },
      { name: 'Unicorn Dream', description: 'Pastel rainbow with gold horns.', extra: [['Candy Buffet', 'set', 3200, 'Styled candy table.']] },
      { name: 'Jungle Safari', description: 'Animals, leaves and warm earth tones.', extra: [['Face Painting', 'hr', 1800, 'Artist for one hour.']] },
      { name: 'Retro Disco', description: 'Mirror balls and neon lights for adults.', extra: [['DJ and Lights', 'set', 6000, 'Four hours of music and lights.']] },
    ],
  },
  {
    name: 'Wedding',
    description: 'Ceremonies and receptions of all sizes.',
    themes: [
      { name: 'Rustic Barn', description: 'Wood, lanterns and wild flowers.', extra: [['Aisle Decor', 'set', 7500, 'Ceremony aisle with lanterns.']] },
      { name: 'Classic White', description: 'Clean white flowers and candles.', extra: [['Bridal Car Flowers', 'set', 2500, 'Car decor in white flowers.']] },
      { name: 'Blush Garden', description: 'Blush pink roses and soft lighting.', extra: [['Sweetheart Table', 'set', 5500, 'Styled couple table.']] },
      { name: 'Modern Minimal', description: 'Neutral tones and simple shapes.', extra: [['Guest Book Corner', 'set', 1500, 'Signing area with signage.']] },
    ],
  },
  {
    name: 'Debut',
    description: '18th birthday celebrations.',
    themes: [
      { name: 'Enchanted Forest', description: 'Fairy lights, moss and flowers.', extra: [['18 Roses Setup', 'set', 3000, 'Stand and roses for the ceremony.']] },
      { name: 'Midnight Glam', description: 'Black, silver and crystal details.', extra: [['18 Candles Setup', 'set', 2800, 'Candle stand and table.']] },
    ],
  },
];

export interface SeedSummary {
  categories: number;
  themes: number;
  inclusions: number;
}

export function seed_sample_data(): SeedSummary | null {
  if (count_rows('categories') > 0) return null;
  const summary: SeedSummary = { categories: 0, themes: 0, inclusions: 0 };
  transaction(() => {
    plans.forEach((plan, plan_index) => {
      const category_id = randomUUID();
      insert_category({ id: category_id, name: plan.name, description: plan.description, image_url: '' });
      summary.categories += 1;
      plan.themes.forEach((theme_plan, theme_index) => {
        const theme_id = randomUUID();
        insert_theme({ id: theme_id, category_id, name: theme_plan.name, description: theme_plan.description, image_url: '' });
        summary.themes += 1;
        const step = 1 + ((plan_index + theme_index) % 3) * 0.08;
        for (const [name, unit, price, description] of [...common, ...theme_plan.extra]) {
          insert_inclusion({
            id: randomUUID(), theme_id, name, unit,
            price_php: Math.round((price * (name === 'Catering' || name === 'Souvenirs' ? 1 : step)) / 5) * 5,
            description, image_url: '',
          });
          summary.inclusions += 1;
        }
      });
    });
  });
  return summary;
}

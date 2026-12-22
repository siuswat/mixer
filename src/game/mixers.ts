import { MixerModelId, ToolType } from '../types';

export interface MixerSpec {
  id: MixerModelId;
  brand: string;
  modelLabel: string;
  shortName: string;
  swatchColor: string;
  accentColor: string;
  maxWatts: number;
  maxSpeed: number;
  pulseLabel: string;
  guardName: string;
  toolNames: Record<ToolType, string>;
}

export const MIXER_LIST: MixerModelId[] = ['kenwood', 'kitchenaid'];

export const MIXER_SPECS: Record<MixerModelId, MixerSpec> = {
  kenwood: {
    id: 'kenwood',
    brand: 'KENWOOD',
    modelLabel: 'CHEF XL · KVL4100S · 1200W',
    shortName: 'Kenwood XL',
    swatchColor: '#cfd4da',
    accentColor: '#c43b31',
    maxWatts: 1200,
    maxSpeed: 8,
    pulseLabel: 'PULSE',
    guardName: 'Splashguard',
    toolNames: {
      'k-beater': 'K-Beater',
      'dough-hook': 'Dough Hook',
      whisk: 'Balloon Whisk',
    },
  },
  kitchenaid: {
    id: 'kitchenaid',
    brand: 'KitchenAid',
    modelLabel: 'ARTISAN · 5QT BLUE · 325W',
    shortName: 'KitchenAid Blue',
    swatchColor: '#1f64b0',
    accentColor: '#1f64b0',
    maxWatts: 325,
    maxSpeed: 10,
    pulseLabel: 'BOOST',
    guardName: 'Pouring Shield',
    toolNames: {
      'k-beater': 'Flat Beater',
      'dough-hook': 'Dough Hook',
      whisk: '6-Wire Whip',
    },
  },
};

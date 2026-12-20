import { ColorPalette } from '../types/studio';

export const COLOR_PALETTES: ColorPalette[] = [
  {
    id: 'brasa',
    name: 'Brasa Nocturna',
    background: '#09090C',
    surface: '#16171F',
    primary: '#FF5A4E',
    secondary: '#FFB347',
    accent: '#FFF1D6',
    text: '#F7F5F2',
  },
  {
    id: 'hielo',
    name: 'Cobalto Glacial',
    background: '#070B14',
    surface: '#101828',
    primary: '#38BDF8',
    secondary: '#818CF8',
    accent: '#E0F2FE',
    text: '#F8FAFC',
  },
  {
    id: 'esmeralda',
    name: 'Jardín Digital',
    background: '#060D0B',
    surface: '#0F1C18',
    primary: '#34D399',
    secondary: '#A3E635',
    accent: '#ECFDF5',
    text: '#F2FBF7',
  },
  {
    id: 'ambar',
    name: 'Oro y Tinta',
    background: '#0D0B09',
    surface: '#1C1814',
    primary: '#F59E0B',
    secondary: '#FB7185',
    accent: '#FEF3C7',
    text: '#FAF7F2',
  },
  {
    id: 'editorial',
    name: 'Papel y Grafito',
    background: '#F4F1EA',
    surface: '#E6E1D6',
    primary: '#111111',
    secondary: '#D9483B',
    accent: '#4F6D7A',
    text: '#141414',
  },
  {
    id: 'coral',
    name: 'Atardecer Puro',
    background: '#110C14',
    surface: '#211826',
    primary: '#FB7185',
    secondary: '#FDBA74',
    accent: '#38BDF8',
    text: '#FFF5F7',
  },
];

export function getPaletteById(id: string): ColorPalette {
  return COLOR_PALETTES.find((p) => p.id === id) ?? COLOR_PALETTES[0];
}

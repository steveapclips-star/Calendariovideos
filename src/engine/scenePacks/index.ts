import { StoryBackdrop } from '../../types/studio';
import { MESSI_PACK_OPTIONS, renderMessiScene } from './messiPack';
import { ScenePackOption, ScenePackRenderContext } from './types';

export type ScenePackId = 'clasico' | 'messi';

export const SCENE_PACK_OPTIONS: Record<string, { label: string; options: ScenePackOption[] }> = {
  messi: {
    label: 'Especial Messi (8 nuevos)',
    options: MESSI_PACK_OPTIONS,
  },
};

export function renderCustomScenePackFrame(ctx: ScenePackRenderContext): boolean {
  if (renderMessiScene(ctx)) return true;
  return false;
}

export function getPackIdForBackdrop(backdrop: StoryBackdrop): ScenePackId {
  if (backdrop.startsWith('messi_')) return 'messi';
  return 'clasico';
}

export function getCustomBackdropPreview(
  backdrop: StoryBackdrop
): { label: string; gradient: string; accent: string } | null {
  switch (backdrop) {
    case 'messi_consultorio':
      return {
        label: 'Consultorio 1.40 m',
        gradient: 'linear-gradient(135deg, #0e1722 0%, #192938 58%, #263f54 100%)',
        accent: '#7DD3FC',
      };
    case 'messi_rosario_noche':
      return {
        label: 'Rosario de noche',
        gradient: 'linear-gradient(135deg, #090d1a 0%, #13192c 55%, #2b1f19 100%)',
        accent: '#FDE68A',
      };
    case 'messi_porton_river':
      return {
        label: 'Portón cerrado',
        gradient: 'linear-gradient(135deg, #10101f 0%, #311b2d 50%, #7a3b2e 100%)',
        accent: '#FDBA74',
      };
    case 'messi_cafe_servilleta':
      return {
        label: 'Café · Servilleta',
        gradient: 'linear-gradient(135deg, #1b110d 0%, #3f2417 55%, #5a3621 100%)',
        accent: '#FEF08A',
      };
    case 'messi_aeropuerto':
      return {
        label: 'Aeropuerto ROS→BCN',
        gradient: 'linear-gradient(135deg, #070d1b 0%, #13213d 55%, #1e3a5f 100%)',
        accent: '#38BDF8',
      };
    case 'messi_camp_nou':
      return {
        label: 'Estadio azulgrana',
        gradient: 'linear-gradient(135deg, #07122b 0%, #1d4ed8 45%, #7f1d1d 100%)',
        accent: '#93C5FD',
      };
    case 'messi_mundial_podio':
      return {
        label: 'Celebración mundial',
        gradient: 'linear-gradient(135deg, #0c1730 0%, #1b3b5c 50%, #70551b 100%)',
        accent: '#FACC15',
      };
    case 'messi_mural_amanecer':
      return {
        label: 'Mural amanecer',
        gradient: 'linear-gradient(135deg, #1e3a5f 0%, #5da2d5 52%, #f5b971 100%)',
        accent: '#FDE68A',
      };
    default:
      return null;
  }
}

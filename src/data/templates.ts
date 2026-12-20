import { AnimationTemplate } from '../types/studio';
import { STORY_TEMPLATES } from './storyTemplates';

export const VISUAL_TEMPLATES: AnimationTemplate[] = [];

export const ANIMATION_TEMPLATES: AnimationTemplate[] = [...STORY_TEMPLATES];

export function getDefaultParamsForTemplate(
  template: AnimationTemplate
): Record<string, number | string | boolean> {
  const out: Record<string, number | string | boolean> = {};
  for (const p of template.params) {
    out[p.key] = p.defaultValue;
  }
  return out;
}

export function getTemplateById(id: string): AnimationTemplate {
  return ANIMATION_TEMPLATES.find((t) => t.id === id) ?? ANIMATION_TEMPLATES[0];
}

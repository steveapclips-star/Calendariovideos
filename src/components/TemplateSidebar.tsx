import React, { useEffect, useRef, useState } from 'react';
import { Clapperboard, FolderOpen, Plus, Trash2 } from 'lucide-react';
import { AnimationTemplate, SavedProject, StorySettings } from '../types/studio';
import { getPaletteById } from '../data/palettes';
import { getTemplateById } from '../data/templates';
import { renderStoryFrame } from '../engine/storyRenderer';

interface MiniPreviewProps {
  story?: StorySettings;
  paletteId: string;
}

const MiniCanvasPreview: React.FC<MiniPreviewProps> = ({ story, paletteId }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !story) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const palette = getPaletteById(paletteId);
    const state: Record<string, any> = {};
    renderStoryFrame(ctx, 180, 320, 1.15, story, palette, state);
  }, [story, paletteId]);

  return (
    <canvas
      ref={ref}
      width={180}
      height={320}
      className="w-11 h-[78px] rounded-md object-cover bg-black shrink-0 border border-white/[0.1]"
    />
  );
};

interface TemplateSidebarProps {
  templates: AnimationTemplate[];
  activeTemplateId: string;
  activeProjectId: string | null;
  projects: SavedProject[];
  onSelectTemplate: (template: AnimationTemplate) => void;
  onSelectProject: (project: SavedProject) => void;
  onDeleteProject: (id: string) => void;
  onSaveProjectClick: () => void;
}

export const TemplateSidebar: React.FC<TemplateSidebarProps> = ({
  templates,
  activeTemplateId,
  activeProjectId,
  projects,
  onSelectTemplate,
  onSelectProject,
  onDeleteProject,
  onSaveProjectClick,
}) => {
  const [tab, setTab] = useState<'presets' | 'proyectos'>('presets');

  return (
    <aside className="flex flex-col h-full w-full bg-[#111319] border-r border-white/[0.08] overflow-hidden">
      {/* Clean 2-tab Switcher: Cine Perfil Presets & Saved Projects */}
      <div className="p-3 border-b border-white/[0.08]">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0A0B0F] border border-white/[0.06]">
          <button
            type="button"
            onClick={() => setTab('presets')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
              tab === 'presets' ? 'bg-[#1F232F] text-white' : 'text-[#8F95A8] hover:text-white'
            }`}
          >
            <Clapperboard className="w-3 h-3 shrink-0" />
            Cine Perfil
          </button>
          <button
            type="button"
            onClick={() => setTab('proyectos')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
              tab === 'proyectos' ? 'bg-[#1F232F] text-white' : 'text-[#8F95A8] hover:text-white'
            }`}
          >
            <FolderOpen className="w-3 h-3 shrink-0" />
            Guardados ({projects.length})
          </button>
        </div>
      </div>

      {/* Scrollable list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {tab === 'presets' &&
          templates.map((tpl) => {
            const isSelected = !activeProjectId && activeTemplateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl)}
                className={`w-full text-left flex items-center gap-3 p-2 rounded-lg transition-colors border ${
                  isSelected
                    ? 'bg-[#1C202B] border-[#FF4D4D]/65 text-white'
                    : 'bg-transparent border-transparent hover:bg-white/[0.04] text-[#D7DBE6]'
                }`}
              >
                <MiniCanvasPreview story={tpl.storyDefaults} paletteId={tpl.defaultPaletteId} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold truncate text-white">{tpl.name}</p>
                  <p className="text-[11px] text-[#FFD447] mt-0.5 truncate">
                    {tpl.category} · {tpl.defaultDuration}s
                  </p>
                  <p className="text-[11px] text-[#6F7689] mt-1 line-clamp-2 leading-snug">
                    {tpl.description}
                  </p>
                </div>
              </button>
            );
          })}

        {tab === 'proyectos' && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={onSaveProjectClick}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-dashed border-white/[0.16] text-xs font-medium text-[#D7DBE6] hover:text-white hover:border-white/[0.3] hover:bg-white/[0.03] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Guardar Short actual
            </button>

            {projects.length === 0 ? (
              <div className="py-10 px-4 text-center">
                <p className="text-xs font-medium text-[#B8BECE]">Aún no tienes proyectos</p>
                <p className="text-[11px] text-[#737A8E] mt-1 leading-relaxed">
                  Guarda tus Shorts armados aquí para volver a editarlos o exportarlos.
                </p>
              </div>
            ) : (
              projects.map((proj) => {
                const isSelected = activeProjectId === proj.id;
                const baseTpl = getTemplateById(proj.templateId);
                return (
                  <div
                    key={proj.id}
                    className={`group flex items-center gap-2.5 p-2 rounded-lg transition-colors border ${
                      isSelected
                        ? 'bg-[#1C202B] border-[#FF4D4D]/60'
                        : 'bg-transparent border-transparent hover:bg-white/[0.04]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProject(proj)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                    >
                      <MiniCanvasPreview story={proj.story} paletteId={proj.paletteId} />
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold truncate text-white">{proj.name}</p>
                        <p className="text-[11px] text-[#8F95A8] mt-0.5 truncate">
                          {baseTpl.category} · {proj.duration}s
                        </p>
                        <p className="text-[10px] text-[#6F7689] mt-0.5 tabular-nums">
                          {new Date(proj.updatedAt).toLocaleDateString('es-ES', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(proj.id)}
                      title="Eliminar proyecto"
                      className="p-1.5 rounded-md text-[#737A8E] hover:text-[#FF6B6B] hover:bg-white/[0.06] transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Subtle footer tip */}
      <div className="px-4 py-3 border-t border-white/[0.06] text-[11px] text-[#7A8094] leading-relaxed">
        Mismo diseño <strong className="text-[#C9CEDB]">Cine Perfil</strong> en cada video. Cambia
        el tono según la tendencia real.
      </div>
    </aside>
  );
};

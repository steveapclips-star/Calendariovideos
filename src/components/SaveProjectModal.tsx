import React, { useEffect, useState } from 'react';
import { Save, X } from 'lucide-react';

interface SaveProjectModalProps {
  open: boolean;
  defaultName: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

export const SaveProjectModal: React.FC<SaveProjectModalProps> = ({
  open,
  defaultName,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(defaultName);

  useEffect(() => {
    if (open) setName(defaultName);
  }, [open, defaultName]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave(trimmed);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl bg-[#141720] border border-white/[0.12] shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Guardar en Mis proyectos</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8F95A8] hover:text-white hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs text-[#B8BECE]">Nombre del proyecto</label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Short bolas pentatónicas #1"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0F15] border border-white/[0.1] text-sm text-white placeholder-[#5C6376] focus:outline-none focus:border-[#FF4D4D]/70"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[#B8BECE] hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF4D4D] hover:bg-[#FF6161] disabled:opacity-40 text-xs font-semibold text-white transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              Guardar
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { Tag } from '../types';
import { Plus, Edit2, Trash2, Tag as TagIcon, Check, Palette } from 'lucide-react';

const PRESET_COLORS = [
  '#10b981', '#059669', '#047857', // Emeralds
  '#06b6d4', '#0284c7', '#3b82f6', // Blues
  '#6366f1', '#8b5cf6', '#a855f7', // Purples
  '#ec4899', '#f43f5e', '#ef4444', // Pinks/Reds
  '#f97316', '#f59e0b', '#eab308', // Oranges/Yellows
  '#64748b', '#475569', '#334155', // Slates
];

export const TagsManager: React.FC = () => {
  const { state, addTag, updateTag, deleteTag } = useFinance();
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [tagName, setTagName] = useState('');
  const [tagColor, setTagColor] = useState('#10b981');
  const [showAddForm, setShowAddForm] = useState(false);

  const handleStartEdit = (tag: Tag) => {
    setIsEditing(tag.id);
    setTagName(tag.name);
    setTagColor(tag.color);
    setShowAddForm(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim() || !isEditing) return;

    updateTag({
      id: isEditing,
      name: tagName.trim(),
      color: tagColor,
      isCustom: true,
    });
    setIsEditing(null);
    setTagName('');
  };

  const handleCreateTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) return;

    addTag({
      name: tagName.trim(),
      color: tagColor,
      isCustom: true,
    });
    setTagName('');
    setShowAddForm(false);
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Tem certeza que deseja excluir a tag "${name}"? Ela será desvinculada dos lançamentos existentes.`)) {
      deleteTag(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <TagIcon className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-800">Gerenciador de Tags & Classificações</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Crie, personalize cores e organize todas as categorias de gastos e receitas do seu dia a dia.
          </p>
        </div>

        <button
          onClick={() => {
            setShowAddForm(true);
            setIsEditing(null);
            setTagName('');
            setTagColor('#10b981');
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm transition active:scale-95"
        >
          <Plus className="w-4 h-4" /> Nova Tag
        </button>
      </div>

      {/* Form (Add or Edit) */}
      {(showAddForm || isEditing) && (
        <form
          onSubmit={isEditing ? handleSaveEdit : handleCreateTag}
          className="bg-white p-5 rounded-2xl border-2 border-emerald-500 shadow-md animate-in slide-in-from-top-2 duration-200 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Palette className="w-4 h-4 text-emerald-600" />
              {isEditing ? 'Editar Tag' : 'Cadastrar Nova Tag'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setIsEditing(null);
              }}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome da Tag / Categoria
              </label>
              <input
                type="text"
                placeholder="Ex: Assinaturas de Streaming, Academia, Pet..."
                value={tagName}
                onChange={(e) => setTagName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                required
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cor Visual
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={tagColor}
                  onChange={(e) => setTagColor(e.target.value)}
                  className="w-10 h-10 rounded-lg cursor-pointer border border-slate-200"
                />
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setTagColor(c)}
                      className={`w-6 h-6 rounded-full transition-transform ${tagColor === c ? 'scale-125 ring-2 ring-slate-900' : 'hover:scale-110'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setIsEditing(null);
              }}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Descartar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              {isEditing ? 'Atualizar Tag' : 'Salvar Tag'}
            </button>
          </div>
        </form>
      )}

      {/* Tags List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {state.tags.map((tag) => {
          // Count usage
          const usageCount = state.transactions.filter(t => t.tagIds.includes(tag.id)).length;

          return (
            <div
              key={tag.id}
              className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-sm transition flex items-center justify-between"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-4 h-4 rounded-full flex-shrink-0 shadow-2xs"
                  style={{ backgroundColor: tag.color }}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">{tag.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {usageCount} lançamento{usageCount === 1 ? '' : 's'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  onClick={() => handleStartEdit(tag)}
                  className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                  title="Editar Tag"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(tag.id, tag.name)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                  title="Excluir Tag"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

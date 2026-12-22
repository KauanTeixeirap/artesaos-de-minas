import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Camera, Images, Plus, Star, X } from 'lucide-react';
import {
  DEFAULT_CITY,
  STATUS_LABELS,
  STATUS_ORDER,
  type Artisan,
  type ArtisanDraft,
  type ContactStatus,
} from '../types/artisan';
import { SUGGESTED_CATEGORIES } from '../data/seedArtisans';
import {
  buildInstagramHref,
  buildTelHref,
  buildWhatsAppHref,
} from '../utils/contactLinks';
import { compressImageFile } from '../utils/imageCompression';

interface ArtisanFormModalProps {
  isOpen: boolean;
  editingArtisan: Artisan | null;
  existingCities: string[];
  existingCategories: string[];
  onClose: () => void;
  onSave: (draft: ArtisanDraft) => Promise<void>;
}

const EMPTY_DRAFT: ArtisanDraft = {
  name: '',
  city: DEFAULT_CITY,
  phone: '',
  address: '',
  produces: '',
  categories: [],
  artisanPhoto: undefined,
  piecePhotos: [],
  notes: '',
  status: 'novo',
  featured: false,
  instagram: '',
  instagramProbavel: false,
};

export function ArtisanFormModal({
  isOpen,
  editingArtisan,
  existingCities,
  existingCategories,
  onClose,
  onSave,
}: ArtisanFormModalProps) {
  const [draft, setDraft] = useState<ArtisanDraft>(EMPTY_DRAFT);
  const [customCategory, setCustomCategory] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setCustomCategory('');
    if (editingArtisan) {
      setDraft({
        id: editingArtisan.id,
        name: editingArtisan.name,
        city: editingArtisan.city || DEFAULT_CITY,
        phone: editingArtisan.phone,
        address: editingArtisan.address,
        produces: editingArtisan.produces,
        categories: [...editingArtisan.categories],
        artisanPhoto: editingArtisan.artisanPhoto,
        piecePhotos: [...editingArtisan.piecePhotos],
        notes: editingArtisan.notes,
        status: editingArtisan.status,
        featured: editingArtisan.featured,
        instagram: editingArtisan.instagram,
        instagramProbavel: editingArtisan.instagramProbavel,
      });
    } else {
      setDraft({
        ...EMPTY_DRAFT,
        categories: [],
        piecePhotos: [],
      });
    }
  }, [isOpen, editingArtisan]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const citySuggestions = useMemo(() => {
    const set = new Set([DEFAULT_CITY, ...existingCities]);
    return Array.from(set).filter(Boolean).slice(0, 8);
  }, [existingCities]);

  const categorySuggestions = useMemo(() => {
    const set = new Set([...SUGGESTED_CATEGORIES, ...existingCategories, ...draft.categories]);
    return Array.from(set).filter(Boolean);
  }, [existingCategories, draft.categories]);

  if (!isOpen) return null;

  const telPreview = buildTelHref(draft.phone);
  const waPreview = buildWhatsAppHref(draft.phone);
  const igPreview = buildInstagramHref(draft.instagram);

  const toggleCategory = (cat: string) => {
    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat],
    }));
  };

  const addCustomCategory = () => {
    const trimmed = customCategory.trim();
    if (!trimmed) return;
    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.includes(trimmed)
        ? prev.categories
        : [...prev.categories, trimmed],
    }));
    setCustomCategory('');
  };

  const handleArtisanPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const dataUrl = await compressImageFile(file);
      setDraft((prev) => ({ ...prev, artisanPhoto: dataUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar foto.');
    } finally {
      setUploading(false);
    }
  };

  const handlePiecePhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const compressed: string[] = [];
      for (const file of Array.from(files)) {
        const dataUrl = await compressImageFile(file);
        compressed.push(dataUrl);
      }
      setDraft((prev) => ({
        ...prev,
        piecePhotos: [...prev.piecePhotos, ...compressed],
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar fotos das peças.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = draft.name.trim();
    if (!trimmedName) {
      setError('Informe o nome da artesã ou do artesão.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        ...draft,
        name: trimmedName,
        city: draft.city.trim() || DEFAULT_CITY,
        phone: draft.phone.trim(),
        address: draft.address.trim(),
        produces: draft.produces.trim(),
        instagram: draft.instagram.trim(),
        instagramProbavel: draft.instagram.trim() ? draft.instagramProbavel : false,
        notes: draft.notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="form-modal-title"
      onClick={onClose}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="form-modal-title">
            {editingArtisan ? 'Editar artesã' : 'Nova artesã'}
          </h2>
          <button
            type="button"
            className="icon-close-btn"
            aria-label="Fechar formulário"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <form id="artisan-form" className="modal-body" onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="field">
              <label className="field-label" htmlFor="field-name">
                Nome *
              </label>
              <input
                id="field-name"
                type="text"
                className="field-input"
                placeholder="Ex.: Maria do Cobre"
                value={draft.name}
                onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                required
                autoFocus
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="field-city">
                Cidade
              </label>
              <input
                id="field-city"
                type="text"
                className="field-input"
                placeholder="Tocantins, MG"
                value={draft.city}
                onChange={(e) => setDraft((prev) => ({ ...prev, city: e.target.value }))}
              />
              <div className="inline-chips">
                {citySuggestions.map((city) => (
                  <button
                    key={city}
                    type="button"
                    className={`chip${draft.city.trim() === city ? ' is-selected' : ''}`}
                    onClick={() => setDraft((prev) => ({ ...prev, city }))}
                    style={{ minHeight: 30, padding: '3px 10px', fontSize: '0.78rem' }}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="field-phone">
                Telefone / WhatsApp
              </label>
              <input
                id="field-phone"
                type="tel"
                className="field-input"
                placeholder="+55 32 9999-9999"
                value={draft.phone}
                onChange={(e) => setDraft((prev) => ({ ...prev, phone: e.target.value }))}
              />
              {(telPreview || waPreview) && (
                <div className="link-preview-row">
                  {telPreview && <span className="link-preview-pill">{telPreview}</span>}
                  {waPreview && <span className="link-preview-pill">{waPreview}</span>}
                </div>
              )}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="field-instagram">
                Instagram
              </label>
              <input
                id="field-instagram"
                type="text"
                className="field-input"
                placeholder="@perfil ou instagram.com/perfil"
                value={draft.instagram}
                onChange={(e) => setDraft((prev) => ({ ...prev, instagram: e.target.value }))}
              />
              {igPreview && (
                <div className="link-preview-row">
                  <span className="link-preview-pill">{igPreview}</span>
                </div>
              )}
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={draft.instagramProbavel}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, instagramProbavel: e.target.checked }))
                  }
                />
                <span>Perfil provável, a confirmar</span>
              </label>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="field-produces">
                O que produz
              </label>
              <input
                id="field-produces"
                type="text"
                className="field-input"
                placeholder="Ex.: Canequinhas de cobre, bichinhos artesanais..."
                value={draft.produces}
                onChange={(e) => setDraft((prev) => ({ ...prev, produces: e.target.value }))}
              />
            </div>

            <div className="field">
              <span className="field-label">Categorias</span>
              <div className="inline-chips">
                {categorySuggestions.map((cat) => {
                  const selected = draft.categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      className={`chip${selected ? ' is-selected' : ''}`}
                      aria-pressed={selected}
                      onClick={() => toggleCategory(cat)}
                      style={{ minHeight: 33, padding: '4px 11px', fontSize: '0.8rem' }}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              <div className="custom-cat-row">
                <input
                  type="text"
                  className="field-input"
                  placeholder="Adicionar nova categoria..."
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomCategory();
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={addCustomCategory}
                  style={{ minHeight: 46 }}
                >
                  <Plus size={16} />
                  Incluir
                </button>
              </div>
            </div>

            <div className="field">
              <span className="field-label">Situação do contato</span>
              <div className="status-switcher">
                {STATUS_ORDER.map((status: ContactStatus) => (
                  <button
                    key={status}
                    type="button"
                    className={`status-switch-btn${
                      draft.status === status ? ` is-active-${status}` : ''
                    }`}
                    aria-pressed={draft.status === status}
                    onClick={() => setDraft((prev) => ({ ...prev, status }))}
                  >
                    {STATUS_LABELS[status]}
                  </button>
                ))}
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={draft.featured}
                  onChange={(e) => setDraft((prev) => ({ ...prev, featured: e.target.checked }))}
                />
                <Star size={16} color="#c88a1e" fill={draft.featured ? '#c88a1e' : 'none'} />
                <span>Destacar na lista</span>
              </label>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="field-address">
                Endereço
              </label>
              <input
                id="field-address"
                type="text"
                className="field-input"
                placeholder="Rua, bairro ou ponto de referência"
                value={draft.address}
                onChange={(e) => setDraft((prev) => ({ ...prev, address: e.target.value }))}
              />
            </div>

            <div className="field">
              <span className="field-label">Foto do artesão</span>
              <div className="upload-row">
                {draft.artisanPhoto && (
                  <div className="photo-preview-wrap">
                    <img src={draft.artisanPhoto} alt="Prévia do artesão" />
                    <button
                      type="button"
                      className="photo-remove-btn"
                      aria-label="Remover foto do artesão"
                      onClick={() => setDraft((prev) => ({ ...prev, artisanPhoto: undefined }))}
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}
                <label className="file-btn-label">
                  <Camera size={16} />
                  <span>{draft.artisanPhoto ? 'Trocar foto' : 'Adicionar foto'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only-input"
                    onChange={(e) => {
                      void handleArtisanPhoto(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="field">
              <span className="field-label">Fotos das peças</span>
              <div className="upload-row">
                {draft.piecePhotos.map((src, idx) => (
                  <div key={`piece-preview-${idx}`} className="photo-preview-wrap">
                    <img src={src} alt={`Peça ${idx + 1}`} />
                    <button
                      type="button"
                      className="photo-remove-btn"
                      aria-label={`Remover foto ${idx + 1} das peças`}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          piecePhotos: prev.piecePhotos.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
                <label className="file-btn-label">
                  <Images size={16} />
                  <span>Adicionar fotos</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only-input"
                    onChange={(e) => {
                      void handlePiecePhotos(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              {uploading && <span className="field-hint">Otimizando imagem...</span>}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="field-notes">
                Observações
              </label>
              <textarea
                id="field-notes"
                className="field-textarea"
                placeholder="Preços médios, prazos, se envia pelos Correios, disponibilidade para dropshipping..."
                value={draft.notes}
                onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </div>

            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </form>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="submit"
            form="artisan-form"
            className="btn btn-primary"
            disabled={saving || uploading}
          >
            {saving ? 'Salvando...' : editingArtisan ? 'Salvar alterações' : 'Cadastrar artesã'}
          </button>
        </div>
      </div>
    </div>
  );
}

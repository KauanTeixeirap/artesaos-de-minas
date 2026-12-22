import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type { Artisan, ArtisanDraft, ContactStatus, FilterState } from './types/artisan';
import { cloneSeedArtisans } from './data/seedArtisans';
import {
  deleteArtisan,
  exportArtisansJson,
  loadArtisans,
  parseImportedArtisansJson,
  replaceAllArtisans,
  upsertArtisan,
} from './storage/artisanStore';
import {
  createInitialFilters,
  filterArtisans,
  getCategoryCounts,
  getCityCounts,
  groupArtisans,
} from './utils/filtering';
import { Header } from './components/Header';
import { SearchAndFilters } from './components/SearchAndFilters';
import { ArtisanCard } from './components/ArtisanCard';
import { ArtisanDetailModal } from './components/ArtisanDetailModal';
import { ArtisanFormModal } from './components/ArtisanFormModal';

export function App() {
  const [artisans, setArtisans] = useState<Artisan[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FilterState>(createInitialFilters);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingArtisan, setEditingArtisan] = useState<Artisan | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    let active = true;
    loadArtisans()
      .then((records) => {
        if (active) setArtisans(records);
      })
      .catch(() => {
        if (active) showToast('Não foi possível carregar os dados salvos.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, [showToast]);

  const categoryCounts = useMemo(() => getCategoryCounts(artisans), [artisans]);
  const cityCounts = useMemo(() => getCityCounts(artisans), [artisans]);
  const filteredArtisans = useMemo(() => filterArtisans(artisans, filters), [artisans, filters]);
  const grouped = useMemo(
    () => groupArtisans(filteredArtisans, filters.groupBy),
    [filteredArtisans, filters.groupBy],
  );

  const selectedArtisan = useMemo(
    () => (selectedId ? artisans.find((a) => a.id === selectedId) ?? null : null),
    [artisans, selectedId],
  );

  const partnerCount = useMemo(
    () => artisans.filter((a) => a.status === 'parceiro').length,
    [artisans],
  );

  const existingCities = useMemo(() => cityCounts.map((c) => c.name), [cityCounts]);
  const existingCategories = useMemo(() => categoryCounts.map((c) => c.name), [categoryCounts]);

  const handleOpenNew = () => {
    setEditingArtisan(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (artisan: Artisan) => {
    setSelectedId(null);
    setEditingArtisan(artisan);
    setFormOpen(true);
  };

  const handleSaveDraft = async (draft: ArtisanDraft) => {
    const now = new Date().toISOString();
    const existing = draft.id ? artisans.find((a) => a.id === draft.id) : undefined;
    const record: Artisan = {
      id: existing?.id ?? `artisan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: draft.name,
      city: draft.city,
      phone: draft.phone,
      address: draft.address,
      produces: draft.produces,
      categories: draft.categories,
      artisanPhoto: draft.artisanPhoto,
      piecePhotos: draft.piecePhotos,
      notes: draft.notes,
      status: draft.status,
      featured: draft.featured,
      instagram: draft.instagram,
      instagramProbavel: draft.instagramProbavel,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    await upsertArtisan(record);
    setArtisans((prev) => {
      const idx = prev.findIndex((item) => item.id === record.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = record;
        return next;
      }
      return [record, ...prev];
    });
    showToast(existing ? 'Ficha atualizada com sucesso.' : `${record.name} cadastrada.`);
  };

  const handleToggleFeatured = async (id: string) => {
    const target = artisans.find((a) => a.id === id);
    if (!target) return;
    const updated: Artisan = {
      ...target,
      featured: !target.featured,
      updatedAt: new Date().toISOString(),
    };
    await upsertArtisan(updated);
    setArtisans((prev) => prev.map((a) => (a.id === id ? updated : a)));
  };

  const handleChangeStatus = async (id: string, status: ContactStatus) => {
    const target = artisans.find((a) => a.id === id);
    if (!target || target.status === status) return;
    const updated: Artisan = {
      ...target,
      status,
      updatedAt: new Date().toISOString(),
    };
    await upsertArtisan(updated);
    setArtisans((prev) => prev.map((a) => (a.id === id ? updated : a)));
    showToast('Situação atualizada.');
  };

  const handleConfirmInstagram = async (id: string) => {
    const target = artisans.find((a) => a.id === id);
    if (!target) return;
    const updated: Artisan = {
      ...target,
      instagramProbavel: false,
      updatedAt: new Date().toISOString(),
    };
    await upsertArtisan(updated);
    setArtisans((prev) => prev.map((a) => (a.id === id ? updated : a)));
    showToast('Perfil do Instagram confirmado.');
  };

  const handleDelete = async (id: string) => {
    await deleteArtisan(id);
    setArtisans((prev) => prev.filter((a) => a.id !== id));
    setSelectedId(null);
    showToast('Artesã removida da lista.');
  };

  const handleExportJson = () => {
    const json = exportArtisansJson(artisans);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `artesaos-de-minas-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Backup JSON exportado.');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const imported = parseImportedArtisansJson(text);
      await replaceAllArtisans(imported);
      setArtisans(imported);
      setFilters(createInitialFilters());
      showToast(`${imported.length} artesãs importadas.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao importar backup.');
    }
  };

  const handleRestoreSeed = async () => {
    if (!window.confirm('Substituir a lista atual pelos 12 dados iniciais de Tocantins, MG?')) {
      return;
    }
    const seed = cloneSeedArtisans();
    await replaceAllArtisans(seed);
    setArtisans(seed);
    setFilters(createInitialFilters());
    showToast('Lista inicial restaurada.');
  };

  const handleSelectRadarQuery = (category: string) => {
    const hasExisting = existingCategories.includes(category);
    if (hasExisting) {
      setFilters((prev) => ({
        ...prev,
        categories: [category],
        query: '',
      }));
    } else {
      setFilters((prev) => ({
        ...prev,
        query: category.split(' ')[0],
      }));
      showToast(`Buscando por "${category}".`);
    }
  };

  return (
    <div className="app-shell">
      <Header
        totalCount={artisans.length}
        partnerCount={partnerCount}
        cityCount={cityCounts.length}
        onAddClick={handleOpenNew}
        onExportJson={handleExportJson}
        onImportJson={(file) => void handleImportJson(file)}
        onRestoreSeed={() => void handleRestoreSeed()}
        onSelectRadarQuery={handleSelectRadarQuery}
      />

      <SearchAndFilters
        filters={filters}
        categoryCounts={categoryCounts}
        cityCounts={cityCounts}
        visibleCount={filteredArtisans.length}
        totalCount={artisans.length}
        onChange={setFilters}
        onClearAll={() =>
          setFilters((prev) => ({
            ...createInitialFilters(),
            groupBy: prev.groupBy,
            sortBy: prev.sortBy,
          }))
        }
      />

      <main className="content-area">
        {loading ? (
          <div className="empty-state">
            <h3>Carregando coleção...</h3>
            <p>Buscando artesãos salvos no dispositivo.</p>
          </div>
        ) : filteredArtisans.length === 0 ? (
          <div className="empty-state">
            <h3>
              {artisans.length === 0
                ? 'Nenhum artesão cadastrado ainda'
                : 'Nenhum resultado para esses filtros'}
            </h3>
            <p>
              {artisans.length === 0
                ? 'Comece adicionando o primeiro artesão da sua curadoria.'
                : 'Tente limpar os filtros ou buscar por outro nome, cidade ou categoria.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              {artisans.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setFilters(createInitialFilters())}
                >
                  Limpar filtros
                </button>
              )}
              <button type="button" className="btn btn-primary" onClick={handleOpenNew}>
                <Plus size={17} />
                Nova artesã
              </button>
            </div>
          </div>
        ) : (
          grouped.map((group) => (
            <section key={group.key} className="group-section">
              {group.label && (
                <div className="group-heading">
                  <h2>{group.label}</h2>
                  <span className="group-count">({group.items.length})</span>
                </div>
              )}
              <div className="artisan-grid">
                {group.items.map((artisan) => (
                  <ArtisanCard
                    key={`${group.key}-${artisan.id}`}
                    artisan={artisan}
                    onOpenDetail={(item) => setSelectedId(item.id)}
                    onToggleFeatured={(id) => void handleToggleFeatured(id)}
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </main>

      <button
        type="button"
        className="mobile-fab"
        onClick={handleOpenNew}
        aria-label="Cadastrar nova artesã"
      >
        <Plus size={20} strokeWidth={2.5} />
        Nova artesã
      </button>

      <ArtisanDetailModal
        artisan={selectedArtisan}
        onClose={() => setSelectedId(null)}
        onEdit={handleOpenEdit}
        onDelete={(id) => void handleDelete(id)}
        onToggleFeatured={(id) => void handleToggleFeatured(id)}
        onChangeStatus={(id, status) => void handleChangeStatus(id, status)}
        onConfirmInstagram={(id) => void handleConfirmInstagram(id)}
      />

      <ArtisanFormModal
        isOpen={formOpen}
        editingArtisan={editingArtisan}
        existingCities={existingCities}
        existingCategories={existingCategories}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveDraft}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;

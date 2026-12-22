import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import {
  STATUS_LABELS,
  STATUS_ORDER,
  type ContactStatus,
  type FilterState,
  type GroupByOption,
  type SortByOption,
} from '../types/artisan';
import { countActiveFilters } from '../utils/filtering';

interface SearchAndFiltersProps {
  filters: FilterState;
  categoryCounts: Array<{ name: string; count: number }>;
  cityCounts: Array<{ name: string; count: number }>;
  visibleCount: number;
  totalCount: number;
  onChange: (next: FilterState) => void;
  onClearAll: () => void;
}

export function SearchAndFilters({
  filters,
  categoryCounts,
  cityCounts,
  visibleCount,
  totalCount,
  onChange,
  onClearAll,
}: SearchAndFiltersProps) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [openSections, setOpenSections] = useState({
    categories: true,
    cities: true,
    status: false,
  });

  const activeCount = countActiveFilters(filters);
  const hasAnyResettable = activeCount > 0 || filters.query.trim().length > 0;

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleCategory = (cat: string) => {
    const exists = filters.categories.includes(cat);
    const categories = exists
      ? filters.categories.filter((item) => item !== cat)
      : [...filters.categories, cat];
    onChange({ ...filters, categories });
  };

  const toggleCity = (city: string) => {
    const exists = filters.cities.includes(city);
    const cities = exists
      ? filters.cities.filter((item) => item !== city)
      : [...filters.cities, city];
    onChange({ ...filters, cities });
  };

  const setStatus = (status: ContactStatus | 'todos') => {
    onChange({ ...filters, status });
  };

  const statusFilterCount =
    (filters.status !== 'todos' ? 1 : 0) + (filters.featuredOnly ? 1 : 0);

  return (
    <section className="controls-sticky" aria-label="Busca e filtros">
      <div className="search-row">
        <div className="search-box">
          <Search size={18} className="search-icon" aria-hidden="true" />
          <input
            id="artisan-search-input"
            type="search"
            className="search-input"
            placeholder="Buscar nome, peça, cidade ou @..."
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            aria-label="Buscar artesãs"
          />
          {filters.query && (
            <button
              type="button"
              className="search-clear"
              aria-label="Limpar busca"
              onClick={() => onChange({ ...filters, query: '' })}
            >
              <X size={15} />
            </button>
          )}
        </div>

        <button
          type="button"
          id="filters-toggle-btn"
          className={`filter-trigger${activeCount > 0 ? ' is-active' : ''}`}
          aria-expanded={panelOpen}
          aria-controls="cascading-filters-panel"
          onClick={() => setPanelOpen((prev) => !prev)}
        >
          <SlidersHorizontal size={17} />
          <span>Filtros</span>
          {activeCount > 0 && (
            <span className="filter-count-badge" aria-label={`${activeCount} filtros ativos`}>
              {activeCount}
            </span>
          )}
          {panelOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>

        {hasAnyResettable && (
          <button
            type="button"
            className="clear-filters-btn"
            onClick={onClearAll}
          >
            <X size={14} />
            Limpar filtros
          </button>
        )}
      </div>

      {panelOpen && (
        <div id="cascading-filters-panel" className="filters-panel">
          {/* Categoria */}
          <div className="filter-section">
            <button
              type="button"
              className="filter-section-trigger"
              aria-expanded={openSections.categories}
              onClick={() => toggleSection('categories')}
            >
              <span>Categoria</span>
              <span className="filter-section-meta">
                {filters.categories.length > 0 && `${filters.categories.length} sel.`}
                {openSections.categories ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </span>
            </button>

            {openSections.categories && (
              <div className="filter-section-body">
                {categoryCounts.map((cat) => {
                  const selected = filters.categories.includes(cat.name);
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      className={`chip${selected ? ' is-selected' : ''}`}
                      aria-pressed={selected}
                      onClick={() => toggleCategory(cat.name)}
                    >
                      <span>{cat.name}</span>
                      <span className="chip-count">{cat.count}</span>
                    </button>
                  );
                })}
                {categoryCounts.length === 0 && (
                  <span className="field-hint">Nenhuma categoria cadastrada ainda.</span>
                )}
              </div>
            )}
          </div>

          {/* Cidade */}
          <div className="filter-section">
            <button
              type="button"
              className="filter-section-trigger"
              aria-expanded={openSections.cities}
              onClick={() => toggleSection('cities')}
            >
              <span>Cidade</span>
              <span className="filter-section-meta">
                {filters.cities.length > 0 && `${filters.cities.length} sel.`}
                {openSections.cities ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </span>
            </button>

            {openSections.cities && (
              <div className="filter-section-body">
                {cityCounts.map((city) => {
                  const selected = filters.cities.includes(city.name);
                  return (
                    <button
                      key={city.name}
                      type="button"
                      className={`chip${selected ? ' is-selected' : ''}`}
                      aria-pressed={selected}
                      onClick={() => toggleCity(city.name)}
                    >
                      <span>{city.name}</span>
                      <span className="chip-count">{city.count}</span>
                    </button>
                  );
                })}
                {cityCounts.length === 0 && (
                  <span className="field-hint">Nenhuma cidade cadastrada ainda.</span>
                )}
              </div>
            )}
          </div>

          {/* Situação & Destaques */}
          <div className="filter-section">
            <button
              type="button"
              className="filter-section-trigger"
              aria-expanded={openSections.status}
              onClick={() => toggleSection('status')}
            >
              <span>Situação e destaque</span>
              <span className="filter-section-meta">
                {statusFilterCount > 0 && `${statusFilterCount} sel.`}
                {openSections.status ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </span>
            </button>

            {openSections.status && (
              <div className="filter-section-body">
                <button
                  type="button"
                  className={`chip${filters.status === 'todos' ? ' is-selected' : ''}`}
                  aria-pressed={filters.status === 'todos'}
                  onClick={() => setStatus('todos')}
                >
                  Todos
                </button>
                {STATUS_ORDER.map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`chip${filters.status === status ? ' is-selected' : ''}`}
                    aria-pressed={filters.status === status}
                    onClick={() => setStatus(status)}
                  >
                    {STATUS_LABELS[status]}
                  </button>
                ))}
                <button
                  type="button"
                  className={`chip${filters.featuredOnly ? ' is-selected' : ''}`}
                  aria-pressed={filters.featuredOnly}
                  onClick={() => onChange({ ...filters, featuredOnly: !filters.featuredOnly })}
                >
                  <Star size={14} fill={filters.featuredOnly ? 'currentColor' : 'none'} />
                  Apenas destaques
                </button>
              </div>
            )}
          </div>

          <div className="filters-footer-row">
            <span className="results-summary">
              {visibleCount} de {totalCount} {totalCount === 1 ? 'artesã' : 'artesãs'} exibidas
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              {hasAnyResettable && (
                <button type="button" className="btn btn-ghost" onClick={onClearAll}>
                  Limpar filtros
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPanelOpen(false)}
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="toolbar-row">
        <span className="results-summary">
          Mostrando <strong>{visibleCount}</strong> de {totalCount}
        </span>

        <div className="toolbar-controls">
          <div className="segmented" role="group" aria-label="Organizar lista">
            {(
              [
                ['none', 'Lista'],
                ['category', 'Categoria'],
                ['city', 'Cidade'],
              ] as Array<[GroupByOption, string]>
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`segmented-btn${filters.groupBy === value ? ' is-selected' : ''}`}
                aria-pressed={filters.groupBy === value}
                onClick={() => onChange({ ...filters, groupBy: value })}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            className="sort-select"
            aria-label="Ordenar artesãs"
            value={filters.sortBy}
            onChange={(e) => onChange({ ...filters, sortBy: e.target.value as SortByOption })}
          >
            <option value="featured">Destaques</option>
            <option value="name">Nome (A–Z)</option>
            <option value="recent">Recentes</option>
          </select>
        </div>
      </div>
    </section>
  );
}

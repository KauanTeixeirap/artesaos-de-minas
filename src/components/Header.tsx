import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  MoreVertical,
  Plus,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { SCOUTING_REFERENCES } from '../data/seedArtisans';

interface HeaderProps {
  totalCount: number;
  partnerCount: number;
  cityCount: number;
  onAddClick: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onRestoreSeed: () => void;
  onSelectRadarQuery: (categoryOrQuery: string) => void;
}

export function Header({
  totalCount,
  partnerCount,
  cityCount,
  onAddClick,
  onExportJson,
  onImportJson,
  onRestoreSeed,
  onSelectRadarQuery,
}: HeaderProps) {
  const [radarOpen, setRadarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  return (
    <header className="site-header">
      <div className="header-top">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 64 64">
              <defs>
                <linearGradient id="hdr-copper" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#D47447" />
                  <stop offset="55%" stopColor="#B4532A" />
                  <stop offset="100%" stopColor="#7D3214" />
                </linearGradient>
              </defs>
              <path d="M12 42 L26 20 L35 33 L42 23 L52 42 Z" fill="url(#hdr-copper)" />
              <circle cx="44" cy="17" r="4" fill="#D47447" />
              <path d="M12 47 H52" stroke="#7D3214" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <h1 className="brand-title">Artesãos de Minas</h1>
            <p className="brand-subtitle">
              Curadoria e cadastro rápido para coleção de arte mineira
            </p>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary header-add-btn"
            onClick={onAddClick}
          >
            <Plus size={18} strokeWidth={2.4} />
            Nova artesã
          </button>

          <div className="menu-anchor" ref={menuRef}>
            <button
              type="button"
              className="btn btn-secondary"
              aria-label="Opções de backup e dados"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              style={{ width: 42, padding: 0 }}
            >
              <MoreVertical size={18} />
            </button>

            {menuOpen && (
              <div className="dropdown-panel" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className="dropdown-item"
                  onClick={() => {
                    setMenuOpen(false);
                    onExportJson();
                  }}
                >
                  <Download size={16} />
                  Exportar backup (JSON)
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="dropdown-item"
                  onClick={() => {
                    setMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                >
                  <Upload size={16} />
                  Importar backup (JSON)
                </button>
                <div className="dropdown-sep" role="separator" />
                <button
                  type="button"
                  role="menuitem"
                  className="dropdown-item dropdown-item-danger"
                  onClick={() => {
                    setMenuOpen(false);
                    onRestoreSeed();
                  }}
                >
                  <RotateCcw size={16} />
                  Restaurar dados iniciais
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only-input"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportJson(file);
                }
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </div>

      <div className="header-meta">
        <div className="summary-stats" aria-label="Resumo da coleção">
          <span className="summary-stat">
            <strong>{totalCount}</strong> {totalCount === 1 ? 'artesã' : 'artesãs'}
          </span>
          <span className="summary-dot" aria-hidden="true" />
          <span className="summary-stat">
            <strong>{partnerCount}</strong> {partnerCount === 1 ? 'parceira' : 'parceiras'}
          </span>
          <span className="summary-dot" aria-hidden="true" />
          <span className="summary-stat">
            <strong>{cityCount}</strong> {cityCount === 1 ? 'cidade' : 'cidades'}
          </span>
        </div>

        <button
          type="button"
          className="radar-toggle"
          aria-expanded={radarOpen}
          onClick={() => setRadarOpen((prev) => !prev)}
        >
          <Compass size={15} />
          Radar de curadoria
          {radarOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {radarOpen && (
        <div className="radar-drawer" aria-label="Referências do que procurar">
          {SCOUTING_REFERENCES.map((ref) => (
            <button
              key={ref.label}
              type="button"
              className="radar-item"
              onClick={() => {
                onSelectRadarQuery(ref.category);
                setRadarOpen(false);
              }}
            >
              <span className="radar-item-title">{ref.label}</span>
              <span className="radar-item-detail">{ref.detail}</span>
            </button>
          ))}
        </div>
      )}
    </header>
  );
}

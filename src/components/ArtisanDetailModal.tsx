import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Pencil,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  STATUS_LABELS,
  STATUS_ORDER,
  type Artisan,
  type ContactStatus,
} from '../types/artisan';
import { formatPhoneDisplay, normalizeInstagramHandle } from '../utils/contactLinks';
import { getInitials } from '../utils/imageCompression';
import { ContactActions } from './ContactActions';

interface ArtisanDetailModalProps {
  artisan: Artisan | null;
  onClose: () => void;
  onEdit: (artisan: Artisan) => void;
  onDelete: (id: string) => void;
  onToggleFeatured: (id: string) => void;
  onChangeStatus: (id: string, status: ContactStatus) => void;
  onConfirmInstagram: (id: string) => void;
}

export function ArtisanDetailModal({
  artisan,
  onClose,
  onEdit,
  onDelete,
  onToggleFeatured,
  onChangeStatus,
  onConfirmInstagram,
}: ArtisanDetailModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  useEffect(() => {
    setConfirmDelete(false);
    setLightboxSrc(null);
  }, [artisan?.id]);

  useEffect(() => {
    if (!artisan) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxSrc) {
          setLightboxSrc(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [artisan, lightboxSrc, onClose]);

  if (!artisan) return null;

  const igHandle = normalizeInstagramHandle(artisan.instagram);
  const phoneDisplay = formatPhoneDisplay(artisan.phone);

  return (
    <>
      <div
        className="modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-modal-title"
        onClick={onClose}
      >
        <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2 id="detail-modal-title">Ficha da artesã</h2>
            <button
              type="button"
              className="icon-close-btn"
              aria-label="Fechar detalhes"
              onClick={onClose}
            >
              <X size={20} />
            </button>
          </div>

          <div className="modal-body">
            <div className="detail-hero">
              <div className="avatar avatar-lg" aria-hidden="true">
                {artisan.artisanPhoto ? (
                  <img src={artisan.artisanPhoto} alt={artisan.name} />
                ) : (
                  getInitials(artisan.name)
                )}
              </div>
              <div className="detail-hero-info">
                <h3 className="detail-name">{artisan.name}</h3>
                <p className="detail-city-line">
                  <MapPin size={15} aria-hidden="true" />
                  {artisan.city || 'Minas Gerais'}
                </p>
              </div>
              <button
                type="button"
                className={`star-toggle${artisan.featured ? ' is-featured' : ''}`}
                style={{ margin: 0 }}
                aria-label={artisan.featured ? 'Remover destaque' : 'Marcar como destaque'}
                aria-pressed={artisan.featured}
                onClick={() => onToggleFeatured(artisan.id)}
              >
                <Star size={24} fill={artisan.featured ? 'currentColor' : 'none'} />
              </button>
            </div>

            <ContactActions
              name={artisan.name}
              phone={artisan.phone}
              instagram={artisan.instagram}
              instagramProbavel={artisan.instagramProbavel}
              size="large"
            />

            {igHandle && artisan.instagramProbavel && (
              <div className="confirm-banner">
                <span>
                  Instagram <strong>@{igHandle}</strong> marcado como perfil provável, a confirmar.
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ minHeight: 36, padding: '0 12px', fontSize: '0.8rem' }}
                  onClick={() => onConfirmInstagram(artisan.id)}
                >
                  <CheckCircle2 size={15} />
                  Confirmar perfil
                </button>
              </div>
            )}

            <div className="detail-block">
              <span className="detail-label">Situação do contato</span>
              <div className="status-switcher" role="group" aria-label="Alterar situação do contato">
                {STATUS_ORDER.map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`status-switch-btn${
                      artisan.status === status ? ` is-active-${status}` : ''
                    }`}
                    aria-pressed={artisan.status === status}
                    onClick={() => onChangeStatus(artisan.id, status)}
                  >
                    {STATUS_LABELS[status]}
                  </button>
                ))}
              </div>
            </div>

            <div className="detail-block">
              <span className="detail-label">O que produz</span>
              <p className="detail-text">{artisan.produces || 'Não informado'}</p>
              {artisan.categories.length > 0 && (
                <div className="card-tags">
                  {artisan.categories.map((cat) => (
                    <span key={cat} className="category-pill">
                      {cat}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="detail-block">
              <span className="detail-label">Telefone / WhatsApp</span>
              <p className="detail-text">{phoneDisplay || 'Não informado'}</p>
            </div>

            {artisan.address && (
              <div className="detail-block">
                <span className="detail-label">Endereço</span>
                <p className="detail-text">{artisan.address}</p>
              </div>
            )}

            {artisan.notes && (
              <div className="detail-block">
                <span className="detail-label">Observações</span>
                <p className="detail-text">{artisan.notes}</p>
              </div>
            )}

            {artisan.piecePhotos.length > 0 && (
              <div className="detail-block">
                <span className="detail-label">Fotos das peças ({artisan.piecePhotos.length})</span>
                <div className="piece-gallery">
                  {artisan.piecePhotos.map((src, idx) => (
                    <button
                      key={`${artisan.id}-piece-${idx}`}
                      type="button"
                      className="piece-photo-btn"
                      aria-label={`Ampliar foto ${idx + 1} das peças`}
                      onClick={() => setLightboxSrc(src)}
                    >
                      <img src={src} alt={`Peça ${idx + 1} de ${artisan.name}`} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="modal-footer">
            {confirmDelete ? (
              <div className="delete-confirm-bar">
                <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Excluir esta artesã?</span>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    onDelete(artisan.id);
                    onClose();
                  }}
                >
                  Sim, excluir
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 size={16} />
                Excluir
              </button>
            )}

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onEdit(artisan)}
            >
              <Pencil size={16} />
              Editar ficha
            </button>
          </div>
        </div>
      </div>

      {lightboxSrc && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Foto ampliada da peça"
          onClick={() => setLightboxSrc(null)}
        >
          <button
            type="button"
            className="lightbox-close"
            aria-label="Fechar imagem ampliada"
            onClick={() => setLightboxSrc(null)}
          >
            <X size={24} />
          </button>
          <img
            src={lightboxSrc}
            alt="Peça ampliada"
            className="lightbox-img"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}

import { MapPin, Star } from 'lucide-react';
import { STATUS_LABELS, type Artisan } from '../types/artisan';
import { normalizeInstagramHandle } from '../utils/contactLinks';
import { getInitials } from '../utils/imageCompression';
import { ContactActions } from './ContactActions';

interface ArtisanCardProps {
  artisan: Artisan;
  onOpenDetail: (artisan: Artisan) => void;
  onToggleFeatured: (id: string) => void;
}

export function ArtisanCard({ artisan, onOpenDetail, onToggleFeatured }: ArtisanCardProps) {
  const igHandle = normalizeInstagramHandle(artisan.instagram);
  const previewPhotos = artisan.piecePhotos.slice(0, 3);
  const extraPhotos = artisan.piecePhotos.length - previewPhotos.length;

  return (
    <article
      className={`artisan-card${artisan.featured ? ' is-featured' : ''}`}
      data-artisan-id={artisan.id}
    >
      {/* Top area uses sibling buttons so nothing overlays the contact links below */}
      <div className="card-header-row">
        <button
          type="button"
          className="card-open-area"
          onClick={() => onOpenDetail(artisan)}
          aria-label={`Ver detalhes de ${artisan.name}`}
        >
          <div className="card-identity">
            <div className="avatar" aria-hidden="true">
              {artisan.artisanPhoto ? (
                <img src={artisan.artisanPhoto} alt="" />
              ) : (
                getInitials(artisan.name)
              )}
            </div>
            <div className="card-title-block">
              <h3 className="card-name">{artisan.name}</h3>
              <span className="card-city">
                <MapPin size={13} aria-hidden="true" />
                {artisan.city || 'Minas Gerais'}
              </span>
            </div>
          </div>

          <p className="card-produces">
            {artisan.produces || 'Peças artesanais não especificadas'}
          </p>

          <div className="card-tags">
            <span className={`status-pill status-${artisan.status}`}>
              {STATUS_LABELS[artisan.status]}
            </span>
            {artisan.categories.map((cat) => (
              <span key={cat} className="category-pill">
                {cat}
              </span>
            ))}
          </div>

          {igHandle && (
            <div className="card-handle-note">
              <span>@{igHandle}</span>
              {artisan.instagramProbavel && (
                <span className="probavel-tag">provável, a confirmar</span>
              )}
            </div>
          )}

          {previewPhotos.length > 0 && (
            <div className="thumb-strip" aria-hidden="true">
              {previewPhotos.map((src, idx) => (
                <img key={`${artisan.id}-thumb-${idx}`} src={src} alt="" className="thumb-mini" />
              ))}
              {extraPhotos > 0 && <span className="thumb-more">+{extraPhotos}</span>}
            </div>
          )}
        </button>

        <button
          type="button"
          className={`star-toggle${artisan.featured ? ' is-featured' : ''}`}
          aria-label={
            artisan.featured
              ? `Remover ${artisan.name} dos destaques`
              : `Destacar ${artisan.name}`
          }
          aria-pressed={artisan.featured}
          onClick={() => onToggleFeatured(artisan.id)}
        >
          <Star size={20} fill={artisan.featured ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Sibling contact footer with native <a> links and zero overlays */}
      <div className="card-contact-bar">
        <ContactActions
          name={artisan.name}
          phone={artisan.phone}
          instagram={artisan.instagram}
          instagramProbavel={artisan.instagramProbavel}
          size="compact"
        />
      </div>
    </article>
  );
}

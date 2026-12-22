import type { MouseEvent } from 'react';
import {
  buildInstagramHref,
  buildTelHref,
  buildWhatsAppHref,
  normalizeInstagramHandle,
} from '../utils/contactLinks';
import { InstagramBrandIcon, PhoneBrandIcon, WhatsAppBrandIcon } from './BrandIcons';

interface ContactActionsProps {
  name: string;
  phone: string;
  instagram: string;
  instagramProbavel: boolean;
  size?: 'compact' | 'large';
}

export function ContactActions({
  name,
  phone,
  instagram,
  instagramProbavel,
  size = 'compact',
}: ContactActionsProps) {
  const telHref = buildTelHref(phone);
  const waHref = buildWhatsAppHref(phone);
  const igHref = buildInstagramHref(instagram);
  const igHandle = normalizeInstagramHandle(instagram);

  // Stop bubbling to any parent card handler without EVER calling preventDefault()
  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation();
  };

  return (
    <div
      className={`contact-actions${size === 'large' ? ' is-large' : ''}`}
      role="group"
      aria-label={`Contatos de ${name}`}
    >
      {telHref ? (
        <a
          className="contact-btn"
          href={telHref}
          aria-label={`Ligar para ${name}`}
          onClick={handleLinkClick}
        >
          <PhoneBrandIcon />
          <span className="contact-btn-label">Ligar</span>
        </a>
      ) : (
        <span className="contact-btn is-disabled" aria-disabled="true" title="Telefone não informado">
          <PhoneBrandIcon />
          <span className="contact-btn-label">Ligar</span>
        </span>
      )}

      {waHref ? (
        <a
          className="contact-btn"
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`WhatsApp de ${name}`}
          onClick={handleLinkClick}
        >
          <WhatsAppBrandIcon />
          <span className="contact-btn-label">WhatsApp</span>
        </a>
      ) : (
        <span className="contact-btn is-disabled" aria-disabled="true" title="WhatsApp não informado">
          <WhatsAppBrandIcon />
          <span className="contact-btn-label">WhatsApp</span>
        </span>
      )}

      {igHref && igHandle ? (
        <a
          className="contact-btn"
          href={igHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={
            instagramProbavel
              ? `Instagram provável de ${name}: @${igHandle} (a confirmar)`
              : `Instagram de ${name}: @${igHandle}`
          }
          onClick={handleLinkClick}
        >
          <InstagramBrandIcon />
          <span className="contact-btn-label">Instagram</span>
          {instagramProbavel && <span className="contact-btn-sub">a confirmar</span>}
        </a>
      ) : (
        <span className="contact-btn is-disabled" aria-disabled="true" title="Instagram não informado">
          <InstagramBrandIcon />
          <span className="contact-btn-label">Instagram</span>
        </span>
      )}
    </div>
  );
}

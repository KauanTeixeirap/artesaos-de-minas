import { afterEach, describe, expect, it } from 'vitest';
import { SEED_ARTISANS, cloneSeedArtisans } from '../data/seedArtisans';
import {
  buildInstagramHref,
  buildTelHref,
  buildWhatsAppHref,
  formatPhoneDisplay,
  normalizeBrazilDigits,
  normalizeInstagramHandle,
} from '../utils/contactLinks';
import {
  countActiveFilters,
  createInitialFilters,
  filterArtisans,
  groupArtisans,
} from '../utils/filtering';
import {
  deleteArtisan,
  loadArtisans,
  replaceAllArtisans,
  setStorageAdapter,
  upsertArtisan,
  type ArtisanStorageAdapter,
} from '../storage/artisanStore';
import type { Artisan } from '../types/artisan';

describe('seed data integrity', () => {
  it('contains all 12 initial artisans from Tocantins, MG', () => {
    expect(SEED_ARTISANS).toHaveLength(12);
    for (const artisan of SEED_ARTISANS) {
      expect(artisan.city).toBe('Tocantins, MG');
      expect(artisan.status).toBe('novo');
    }
  });

  it('marks Marcia Bala De Coco Instagram as probable (@marcia_magda_)', () => {
    const marcia = SEED_ARTISANS.find((a) => a.name.includes('Marcia'));
    expect(marcia).toBeDefined();
    expect(marcia?.instagram).toBe('marcia_magda_');
    expect(marcia?.instagramProbavel).toBe(true);
  });
});

describe('contactLinks', () => {
  it('preserves 12-digit and 13-digit Brazilian phone numbers exactly', () => {
    expect(normalizeBrazilDigits('+55 32 9974-0768')).toBe('553299740768');
    expect(normalizeBrazilDigits('+55 11 98458-4546')).toBe('5511984584546');
    expect(normalizeBrazilDigits('32 9974-0768')).toBe('553299740768');
    expect(normalizeBrazilDigits('11 98458-4546')).toBe('5511984584546');
  });

  it('builds exact tel: and wa.me URLs for all 12 seed artisans', () => {
    const expectedPairs: Array<[string, string, string]> = [
      ['Alessandra Vieira Botelho', 'tel:+553299740768', 'https://wa.me/553299740768'],
      ['Carmem Artesa Eloisa', 'tel:+553298713008', 'https://wa.me/553298713008'],
      ['Glauciane Artesa (Ateliê Menina Bonita)', 'tel:+553284115327', 'https://wa.me/553284115327'],
      ['Luana Artesa', 'tel:+553298291874', 'https://wa.me/553298291874'],
      ['Marcia Bala De Coco', 'tel:+553299015866', 'https://wa.me/553299015866'],
      ['Eliane', 'tel:+553299254531', 'https://wa.me/553299254531'],
      ['Lucélia Crochê', 'tel:+5511984584546', 'https://wa.me/5511984584546'],
      ['Letícia Mendes', 'tel:+553299941242', 'https://wa.me/553299941242'],
      ['Neide Artesa', 'tel:+553299118481', 'https://wa.me/553299118481'],
      ['Joyce', 'tel:+553299355868', 'https://wa.me/553299355868'],
      ['Thais Geleia Peixoto Santiago', 'tel:+553284747603', 'https://wa.me/553284747603'],
      ['Débora Artesa', 'tel:+553299841570', 'https://wa.me/553299841570'],
    ];

    for (const [name, expectedTel, expectedWa] of expectedPairs) {
      const artisan = SEED_ARTISANS.find((a) => a.name === name);
      expect(artisan, `missing artisan ${name}`).toBeDefined();
      expect(buildTelHref(artisan!.phone)).toBe(expectedTel);
      expect(buildWhatsAppHref(artisan!.phone)).toBe(expectedWa);
    }
  });

  it('builds exact Instagram URLs for seed artisans and strips URL prefixes/@', () => {
    expect(buildInstagramHref('@alessandravieirabotelho')).toBe(
      'https://instagram.com/alessandravieirabotelho',
    );
    expect(buildInstagramHref('https://www.instagram.com/glauciane_delfino_bolsas/?igsh=abc')).toBe(
      'https://instagram.com/glauciane_delfino_bolsas',
    );
    expect(buildInstagramHref('marcia_magda_')).toBe('https://instagram.com/marcia_magda_');
    expect(normalizeInstagramHandle('   ')).toBeNull();
    expect(buildInstagramHref('')).toBeNull();
  });

  it('formats phone display cleanly for 12 and 13 digits', () => {
    expect(formatPhoneDisplay('+553299740768')).toBe('+55 32 9974-0768');
    expect(formatPhoneDisplay('+5511984584546')).toBe('+55 11 98458-4546');
  });
});

describe('filtering and grouping', () => {
  it('performs accent-insensitive search', () => {
    const base = createInitialFilters();
    const crocheResults = filterArtisans(SEED_ARTISANS, { ...base, query: 'croche' });
    expect(crocheResults.map((a) => a.name)).toEqual(['Eliane', 'Lucélia Crochê']);

    const lacosResults = filterArtisans(SEED_ARTISANS, { ...base, query: 'lacos' });
    expect(lacosResults.map((a) => a.name)).toEqual(['Débora Artesa', 'Letícia Mendes']);
  });

  it('counts active cascading filters accurately', () => {
    const base = createInitialFilters();
    expect(countActiveFilters(base)).toBe(0);
    expect(
      countActiveFilters({
        ...base,
        categories: ['Amigurumi', 'Crochê'],
        cities: ['Tocantins, MG'],
        status: 'parceiro',
        featuredOnly: true,
      }),
    ).toBe(5);
  });

  it('filters by category and city in cascade', () => {
    const extra: Artisan = {
      id: 'extra-ouro-preto',
      name: 'Mestre João do Cobre',
      city: 'Ouro Preto, MG',
      phone: '+55 31 99999-1234',
      address: '',
      produces: 'Canequinhas de cobre',
      categories: ['Cobre e Metais'],
      piecePhotos: [],
      notes: '',
      status: 'parceiro',
      featured: true,
      instagram: 'joaocobre',
      instagramProbavel: false,
      createdAt: '2026-12-22T12:00:00.000Z',
      updatedAt: '2026-12-22T12:00:00.000Z',
    };
    const dataset = [...cloneSeedArtisans(), extra];
    const base = createInitialFilters();

    expect(
      filterArtisans(dataset, { ...base, cities: ['Ouro Preto, MG'] }).map((a) => a.id),
    ).toEqual(['extra-ouro-preto']);

    expect(
      filterArtisans(dataset, {
        ...base,
        categories: ['Cobre e Metais'],
        cities: ['Tocantins, MG'],
      }),
    ).toHaveLength(0);
  });

  it('groups by city and category', () => {
    const byCity = groupArtisans(SEED_ARTISANS, 'city');
    expect(byCity).toHaveLength(1);
    expect(byCity[0].label).toBe('Tocantins, MG');
    expect(byCity[0].items).toHaveLength(12);

    const byCategory = groupArtisans(SEED_ARTISANS, 'category');
    const crocheGroup = byCategory.find((g) => g.label === 'Crochê');
    expect(crocheGroup?.items).toHaveLength(2);
  });
});

describe('pluggable storage adapter', () => {
  afterEach(() => {
    setStorageAdapter(null);
  });

  it('delegates CRUD operations to a custom adapter (e.g. Muse / Meta Spaces)', async () => {
    let memory: Artisan[] = [];
    const adapter: ArtisanStorageAdapter = {
      async loadAll() {
        return [...memory];
      },
      async save(artisan) {
        const idx = memory.findIndex((i) => i.id === artisan.id);
        if (idx >= 0) memory[idx] = artisan;
        else memory.push(artisan);
      },
      async remove(id) {
        memory = memory.filter((i) => i.id !== id);
      },
      async replaceAll(artisans) {
        memory = [...artisans];
      },
    };

    setStorageAdapter(adapter);

    const sample: Artisan = {
      ...cloneSeedArtisans()[0],
      id: 'muse-1',
      name: 'Ateliê do Cobre',
    };

    await replaceAllArtisans([sample]);
    expect(await loadArtisans()).toHaveLength(1);

    await upsertArtisan({ ...sample, id: 'muse-2', name: 'Insetos em Arame' });
    expect(await loadArtisans()).toHaveLength(2);

    await deleteArtisan('muse-1');
    const remaining = await loadArtisans();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].name).toBe('Insetos em Arame');
  });
});

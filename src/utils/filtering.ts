import type { Artisan, FilterState, GroupByOption } from '../types/artisan';

export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getCategoryCounts(artisans: Artisan[]): Array<{ name: string; count: number }> {
  const map = new Map<string, number>();
  for (const artisan of artisans) {
    const uniqueCats = new Set(artisan.categories.map((c) => c.trim()).filter(Boolean));
    for (const cat of uniqueCats) {
      map.set(cat, (map.get(cat) ?? 0) + 1);
    }
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'));
}

export function getCityCounts(artisans: Artisan[]): Array<{ name: string; count: number }> {
  const map = new Map<string, number>();
  for (const artisan of artisans) {
    const city = artisan.city.trim();
    if (!city) continue;
    map.set(city, (map.get(city) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'));
}

export function countActiveFilters(filters: FilterState): number {
  let count = filters.categories.length + filters.cities.length;
  if (filters.status !== 'todos') count += 1;
  if (filters.featuredOnly) count += 1;
  return count;
}

export function filterArtisans(artisans: Artisan[], filters: FilterState): Artisan[] {
  const query = normalizeSearch(filters.query);

  const filtered = artisans.filter((artisan) => {
    if (filters.featuredOnly && !artisan.featured) {
      return false;
    }

    if (filters.status !== 'todos' && artisan.status !== filters.status) {
      return false;
    }

    if (filters.categories.length > 0) {
      const hasCategory = artisan.categories.some((cat) => filters.categories.includes(cat));
      if (!hasCategory) return false;
    }

    if (filters.cities.length > 0) {
      if (!filters.cities.includes(artisan.city.trim())) return false;
    }

    if (query) {
      const haystack = normalizeSearch(
        [
          artisan.name,
          artisan.city,
          artisan.produces,
          artisan.categories.join(' '),
          artisan.instagram,
          artisan.notes,
          artisan.address,
          artisan.phone,
        ].join(' '),
      );
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'featured') {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.name.localeCompare(b.name, 'pt-BR');
    }
    if (filters.sortBy === 'recent') {
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }
    return a.name.localeCompare(b.name, 'pt-BR');
  });
}

export interface ArtisanGroup {
  key: string;
  label: string;
  items: Artisan[];
}

export function groupArtisans(artisans: Artisan[], groupBy: GroupByOption): ArtisanGroup[] {
  if (groupBy === 'none') {
    return [{ key: 'all', label: '', items: artisans }];
  }

  const map = new Map<string, Artisan[]>();

  for (const artisan of artisans) {
    if (groupBy === 'city') {
      const city = artisan.city.trim() || 'Sem cidade';
      const list = map.get(city) ?? [];
      list.push(artisan);
      map.set(city, list);
    } else {
      const cats = artisan.categories.length > 0 ? artisan.categories : ['Sem categoria'];
      for (const cat of cats) {
        const key = cat.trim() || 'Sem categoria';
        const list = map.get(key) ?? [];
        list.push(artisan);
        map.set(key, list);
      }
    }
  }

  return Array.from(map.entries())
    .map(([label, items]) => ({ key: `${groupBy}-${label}`, label, items }))
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
}

export function createInitialFilters(): FilterState {
  return {
    query: '',
    categories: [],
    cities: [],
    status: 'todos',
    featuredOnly: false,
    groupBy: 'none',
    sortBy: 'featured',
  };
}

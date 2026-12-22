export type ContactStatus = 'novo' | 'conversado' | 'parceiro';

export type GroupByOption = 'none' | 'category' | 'city';

export type SortByOption = 'featured' | 'name' | 'recent';

export interface Artisan {
  id: string;
  name: string;
  city: string;
  phone: string;
  address: string;
  produces: string;
  categories: string[];
  artisanPhoto?: string;
  piecePhotos: string[];
  notes: string;
  status: ContactStatus;
  featured: boolean;
  instagram: string;
  instagramProbavel: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ArtisanDraft = Omit<Artisan, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

export interface FilterState {
  query: string;
  categories: string[];
  cities: string[];
  status: ContactStatus | 'todos';
  featuredOnly: boolean;
  groupBy: GroupByOption;
  sortBy: SortByOption;
}

export const STATUS_LABELS: Record<ContactStatus, string> = {
  novo: 'Novo',
  conversado: 'Já conversado',
  parceiro: 'Parceiro',
};

export const STATUS_ORDER: ContactStatus[] = ['novo', 'conversado', 'parceiro'];

export const DEFAULT_CITY = 'Tocantins, MG';

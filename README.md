# Artesãos de Minas

Aplicativo web mobile-first para cadastro, organização e curadoria de artesãos de Minas Gerais — pensado para montar uma coleção de arte mineira (modelo de dropshipping / curadoria de peças artesanais).

**Referências do radar de curadoria:** canequinhas de cobre, bichinhos artesanais e insetos artesanais.

---

## Funcionalidades

- **Lista de artesãs em cartões responsivos**: 1 coluna no celular, 2 no tablet e 3 no desktop.
- **Busca sem acentos** por nome, cidade, peça produzida, categoria, `@instagram`, endereço ou observações.
- **Botão "Filtros" em cascata** com seções retráteis por **Categoria**, **Cidade** e **Situação e destaque**, contador de filtros ativos no botão e ação **Limpar filtros**.
- **Organização da coleção**: alternância rápida entre **Lista**, **Por categoria** e **Por cidade**, além de ordenação (Destaques primeiro, Nome A–Z, Atualizadas recentemente).
- **Cadastro rápido pelo celular** (`+ Nova artesã`): nome, cidade (padrão `Tocantins, MG` com sugestões rápidas), telefone/WhatsApp (com prévia dos links gerados), Instagram (com opção *"Perfil provável, a confirmar"*), o que produz, categorias (sugestões + categoria personalizada), situação do contato (`Novo`, `Já conversado`, `Parceiro`), destaque, endereço, foto do artesão, fotos das peças (com compressão automática via Canvas) e observações.
- **Ficha de detalhes completa**: galeria de peças com ampliação (lightbox), troca de situação em 1 toque, botão **"Confirmar perfil"** para perfis marcados como prováveis, edição e exclusão com confirmação.
- **Radar de curadoria** recolhível no topo com acesso rápido às referências de busca.
- **Backup em JSON**: exportar e importar backup completo ou restaurar os 12 dados iniciais.

---

## Garantia dos botões de contato (Ligar, WhatsApp e Instagram)

Todos os botões de contato (nos cartões e nos detalhes) foram construídos para responder com confiabilidade no celular:

- São **links HTML nativos (`<a>`)** — nunca `<button>` com JavaScript simulando navegação e nunca com `preventDefault()`.
- Usam fundo cinza suave (`#ECE9E3`) e logos nas cores oficiais de cada aplicativo (Telefone azul `#0A84FF`, WhatsApp verde `#25D366` e Instagram em gradiente oficial).
- **Sem overlay por cima**: a área clicável de abrir detalhes (`<button className="card-open-area">`) e o botão de destaque (`<button className="star-toggle">`) são **irmãos** do rodapé de contato (`<div className="card-contact-bar">`), que ainda possui `position: relative; z-index: 2`.
- **Área de toque mobile adequada**: `min-height: 48px` nos cartões (`58px` nos detalhes).
- **Normalização de números BR** (`src/utils/contactLinks.ts`): preserva números de 12 dígitos (`55` + DDD + 8 dígitos, ex.: `tel:+553299740768`, `https://wa.me/553299740768`) e 13 dígitos (`55` + DDD + 9 dígitos, ex.: `tel:+5511984584546`, `https://wa.me/5511984584546`) exatamente como cadastrados, sem inventar nem remover o dígito `9`.
- **Instagram**: remove `@`, espaços e URLs completas para gerar `https://instagram.com/<perfil>`. Perfis marcados como prováveis continuam 100% clicáveis e exibem a tag **a confirmar**.

---

## Integração com Muse / Espaços (Storage Adapter)

A camada de persistência em [`src/storage/artisanStore.ts`](src/storage/artisanStore.ts) foi desacoplada da interface por meio de uma interface simples (`ArtisanStorageAdapter`):

```ts
export interface ArtisanStorageAdapter {
  loadAll(): Promise<Artisan[]>;
  save(artisan: Artisan): Promise<void>;
  remove(id: string): Promise<void>;
  replaceAll(artisans: Artisan[]): Promise<void>;
}
```

Por padrão, o app usa **IndexedDB** (`artesaos-de-minas-db`, com fallback automático para `localStorage`) e faz o seed inicial dos 12 artesãos de Tocantins, MG na primeira execução.

Para que o **Muse** (ou outro host de Espaços) gerencie o armazenamento sem alterar nenhum componente de UI, há **3 formas**:

1. **Hook global antes do mount** (`window.__ARTESAOS_STORAGE__`):
   ```ts
   window.__ARTESAOS_STORAGE__ = {
     async loadAll() { /* ... */ },
     async save(artisan) { /* ... */ },
     async remove(id) { /* ... */ },
     async replaceAll(artisans) { /* ... */ },
   };
   ```
2. **Registro programático** em `src/main.tsx` (ou no entrypoint do espaço):
   ```ts
   import { setStorageAdapter } from './storage/artisanStore';
   setStorageAdapter(meuAdapter);
   ```
3. **Substituição direta** do adapter padrão dentro de `src/storage/artisanStore.ts`.

---

## Dados iniciais (Tocantins, MG)

Os 12 registros iniciais ficam em `src/data/seedArtisans.ts`:

1. Alessandra Vieira Botelho — `+55 32 9974-0768` — Decoração em chinelo — `@alessandravieirabotelho`
2. Carmem Artesa Eloisa — `+55 32 9871-3008` — Sabonetes e cremes
3. Glauciane Artesa (Ateliê Menina Bonita) — `+55 32 8411-5327` — Bolsas — `@glauciane_delfino_bolsas`
4. Luana Artesa — `+55 32 9829-1874` — Brinquedos de madeirinha de encaixe
5. Marcia Bala De Coco — `+55 32 9901-5866` — Bala de coco — `@marcia_magda_` *(provável, a confirmar)*
6. Eliane — `+55 32 9925-4531` — Crochê
7. Lucélia Crochê — `+55 11 98458-4546` — Amigurumi
8. Letícia Mendes — `+55 32 9994-1242` — Laços
9. Neide Artesa — `+55 32 9911-8481` — Tapetes
10. Joyce — `+55 32 9935-5868` — Amigurumi
11. Thais Geleia Peixoto Santiago — `+55 32 8474-7603` — Geleia
12. Débora Artesa — `+55 32 9984-1570` — Laços

---

## Como rodar localmente

```bash
npm install
npm run dev       # servidor local de desenvolvimento
npm test          # testes unitários (Vitest)
npm run build     # type-check (tsc -b) + build de produção
```

---

## Estrutura de pastas

```text
src/
├── __tests__/app.test.ts       # Testes de links, seed, filtros, agrupamento e storage adapter
├── components/
│   ├── ArtisanCard.tsx         # Cartão sem overlay sobre o rodapé de contato
│   ├── ArtisanDetailModal.tsx  # Ficha detalhada, lightbox e confirmação de perfil
│   ├── ArtisanFormModal.tsx    # Cadastro/edição mobile com compressão de fotos
│   ├── BrandIcons.tsx          # Logos oficiais em SVG (useId para gradiente do Instagram)
│   ├── ContactActions.tsx      # Links reais <a> para Ligar, WhatsApp e Instagram
│   ├── Header.tsx              # Cabeçalho, resumo, radar de curadoria e backup JSON
│   └── SearchAndFilters.tsx    # Busca e filtros em cascata (categoria/cidade/situação)
├── data/seedArtisans.ts        # 12 artesãos iniciais + categorias e referências
├── storage/artisanStore.ts     # Interface plugável + IndexedDB/localStorage fallback
├── styles/
│   ├── tokens.css              # Design tokens (paleta editorial mineira)
│   └── app.css                 # Estilos mobile-first em Vanilla CSS
├── types/artisan.ts            # Tipos TypeScript do domínio
└── utils/
    ├── contactLinks.ts         # Normalização tel:, wa.me e instagram.com
    ├── filtering.ts            # Busca sem acentos, contagem de filtros e agrupamento
    └── imageCompression.ts     # Compressão de imagens via Canvas + iniciais
```

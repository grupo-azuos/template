import { useSyncExternalStore } from 'react';

import { createPreferenceStore } from '../../utils/preference-store.util';

/**
 * Cards ou lista — uma preferência do SISTEMA, não de uma tela: quem escolhe liga uma vez e toda
 * tela de dados passa a abrir assim.
 *
 * CARDS POR PADRÃO (padrão de tela de dados, skill `ui-standards`): quem nunca tocou no botão vê a
 * grade de cards em qualquer largura. Quem escolhe a lista grava `auto` — a lista no computador e
 * os cards no celular, onde a tabela não cabe.
 */

export type TableView = 'auto' | 'cards';

const STORAGE_KEY = 'azuos-table-view';

const store = createPreferenceStore<TableView>({
  key: STORAGE_KEY,
  fallback: () => 'cards',
  parse: (raw) => (raw === 'cards' ? 'cards' : raw === 'auto' ? 'auto' : null),
});

export type TableViewModel = {
  view: TableView;
  /** O que cada tela pergunta: "devo forçar cartões, mesmo tendo espaço para a tabela?" */
  forceCards: boolean;
  actions: { onToggle: () => void };
};

export function useTableView(): TableViewModel {
  const view = useSyncExternalStore(store.subscribe, store.read, () => 'cards' as const);

  return {
    view,
    forceCards: view === 'cards',
    actions: {
      onToggle: () => store.write(view === 'cards' ? 'auto' : 'cards'),
    },
  };
}

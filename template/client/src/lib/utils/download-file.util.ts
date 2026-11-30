/**
 * Faz o navegador baixar um arquivo que já está em memória (um `Blob` vindo da API), sem precisar
 * de um endereço fixo para ele — o link é criado, usado uma vez e desfeito.
 */
export function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;

  document.body.appendChild(anchor);

  /**
   * `finally`: a limpeza acontece MESMO SE O CLIQUE FALHAR.
   *
   * `createObjectURL` prende o arquivo inteiro na memória do navegador até alguém desfazer o
   * endereço. Com a limpeza depois do clique, um clique que explodisse — bloqueador de pop-up,
   * extensão, navegador antigo — deixaria o relatório inteiro preso ali e um link morto pendurado
   * na página, a cada tentativa. A aba iria engordando sem nada na tela explicando por quê.
   */
  try {
    anchor.click();
  } finally {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }
}

/**
 * O ENDEREÇO RESOLVIDO NA HORA DO CLIQUE — para o arquivo cujo link expira (o endereço assinado
 * do armazenamento vale minutos): a lista não carrega um endereço que já estará vencido quando a
 * pessoa clicar, e pede um novo no clique.
 *
 * ABRIR: a aba nova nasce JÁ no clique, vazia, e só depois recebe o endereço. Abrir a aba depois
 * da espera (`await`) é o que o bloqueador de pop-up recusa — ele só deixa abrir dentro do gesto
 * da pessoa. Sem ligação de volta com a aba de origem (`opener = null`), como o `noopener` do link.
 * Se o endereço não vier, a aba vazia fecha: aba em branco aberta é defeito à vista.
 */
export async function openResolvedUrl(resolve: () => Promise<string>): Promise<void> {
  const tab = window.open('about:blank', '_blank');
  if (tab) tab.opener = null;

  try {
    const url = await resolve();
    if (tab) {
      tab.location.href = url;
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  } catch (error) {
    tab?.close();
    throw error;
  }
}

/** BAIXAR: o endereço chega, e um link de uma vez só salva o arquivo com o nome original. */
export async function downloadResolvedUrl(
  resolve: () => Promise<string>,
  fileName: string,
): Promise<void> {
  const url = await resolve();
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener noreferrer';

  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    document.body.removeChild(anchor);
  }
}

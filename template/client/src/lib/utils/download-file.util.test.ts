import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { downloadResolvedUrl, openResolvedUrl, triggerBrowserDownload } from './download-file.util';

const createObjectURL = vi.fn(() => 'blob:fake');
const revokeObjectURL = vi.fn();

beforeEach(() => {
  createObjectURL.mockClear();
  revokeObjectURL.mockClear();
  vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('triggerBrowserDownload', () => {
  // feliz
  it('hands the file to the browser with the name it should be saved as', () => {
    const clicks: string[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicks.push(this.download);
    });

    triggerBrowserDownload(new Blob(['x']), 'tarefas.csv');

    expect(clicks).toEqual(['tarefas.csv']);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake');

    click.mockRestore();
  });

  // triste
  /**
   * `createObjectURL` prende o arquivo inteiro na memória do navegador até alguém desfazer o
   * endereço. Sem a limpeza no `finally`, um clique que explodisse — bloqueador de pop-up, extensão,
   * navegador antigo — deixaria o relatório preso ali e um link morto pendurado na página, a cada
   * tentativa, e a aba iria engordando sem nada na tela explicando por quê.
   */
  it('cleans up even when the click itself fails', () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
      throw new Error('bloqueado');
    });

    expect(() => triggerBrowserDownload(new Blob(['x']), 'tarefas.csv')).toThrow('bloqueado');
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake');
    expect(document.querySelector('a[download]')).not.toBeInTheDocument();

    click.mockRestore();
  });
});

describe('openResolvedUrl', () => {
  // feliz
  /* A aba nasce no clique (o bloqueador só deixa abrir ali) e recebe o endereço quando ele chega. */
  it('opens the tab on the click and sends it to the address once it arrives', async () => {
    const tab = { opener: {}, location: { href: '' }, close: vi.fn() };
    const open = vi.fn(() => tab);
    vi.stubGlobal('open', open);

    await openResolvedUrl(() => Promise.resolve('https://cdn/assinado.pdf'));

    expect(open).toHaveBeenCalledWith('about:blank', '_blank');
    expect(tab.opener).toBeNull();
    expect(tab.location.href).toBe('https://cdn/assinado.pdf');
  });

  // triste
  it('closes the blank tab when the address does not come', async () => {
    const tab = { opener: {}, location: { href: '' }, close: vi.fn() };
    vi.stubGlobal(
      'open',
      vi.fn(() => tab),
    );

    await expect(openResolvedUrl(() => Promise.reject(new Error('expirou')))).rejects.toThrow(
      'expirou',
    );
    expect(tab.close).toHaveBeenCalledOnce();
  });
});

describe('downloadResolvedUrl', () => {
  // feliz
  it('saves the resolved address with the original file name, and leaves no link behind', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await downloadResolvedUrl(() => Promise.resolve('https://cdn/nota.pdf'), 'nota.pdf');

    const anchor = click.mock.contexts[0] as HTMLAnchorElement;
    expect(anchor.href).toBe('https://cdn/nota.pdf');
    expect(anchor.download).toBe('nota.pdf');
    expect(document.querySelector('a[download]')).toBeNull();
    click.mockRestore();
  });

  // triste
  it('saves nothing when the address does not come', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await expect(
      downloadResolvedUrl(() => Promise.reject(new Error('negado')), 'nota.pdf'),
    ).rejects.toThrow('negado');
    expect(click).not.toHaveBeenCalled();
    click.mockRestore();
  });
});

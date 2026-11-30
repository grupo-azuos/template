import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Paperclip } from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AzuosFileLinks, fileKindOf } from './azuos-file-links.component';

const FILE = {
  fileName: 'Atestado médico.pdf',
  viewUrl: '/api/v1/employees/7/medical-certificates/1/file?mode=view',
  downloadUrl: '/api/v1/employees/7/medical-certificates/1/file',
};

describe('AzuosFileLinks', () => {
  // feliz
  it('opens the file in a new tab, without asking the browser to save it', () => {
    render(<AzuosFileLinks data={FILE} />);
    const open = screen.getByRole('link', { name: 'Abrir Atestado médico.pdf' });

    expect(open).toHaveAttribute('href', FILE.viewUrl);
    expect(open).toHaveAttribute('target', '_blank');
    expect(open).not.toHaveAttribute('download');
    expect(open).toHaveTextContent('Abrir');
  });

  // feliz
  it('downloads the file with its original name from the pill beside it', () => {
    render(<AzuosFileLinks data={FILE} />);
    const download = screen.getByRole('link', { name: 'Baixar Atestado médico.pdf' });

    expect(download).toHaveAttribute('href', FILE.downloadUrl);
    expect(download).toHaveAttribute('download', 'Atestado médico.pdf');
  });

  // feliz
  it('shows the given label and icon on the open link', () => {
    const { container } = render(
      <AzuosFileLinks
        data={{ ...FILE, openLabel: 'Atestado médico.pdf' }}
        ui={{ openIcon: Paperclip }}
      />,
    );

    expect(screen.getByRole('link', { name: 'Abrir Atestado médico.pdf' })).toHaveTextContent(
      'Atestado médico.pdf',
    );
    expect(container.querySelectorAll('svg')).toHaveLength(2);
  });

  // triste
  /* O endereço assinado não pode viajar como referência para o site que o arquivo abrir. */
  it('does not leak the signed address as referrer on either link', () => {
    render(<AzuosFileLinks data={FILE} />);

    for (const link of screen.getAllByRole('link')) {
      expect(link.getAttribute('rel')).toContain('noreferrer');
    }
  });

  // feliz
  it('shows the file row with the kind, size and both actions in the card layout', () => {
    const { container } = render(
      <AzuosFileLinks data={{ ...FILE, sizeLabel: '182 KB' }} ui={{ layout: 'card' }} />,
    );

    expect(container.querySelector('[data-slot="file-card"]')).toBeInTheDocument();
    expect(screen.getByText('PDF · 182 KB')).toBeInTheDocument();
    expect(container.querySelector('.bg-hue-red')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: `Abrir ${FILE.fileName}` })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: `Baixar ${FILE.fileName}` })).toBeInTheDocument();
  });

  // triste
  it('falls back to a plain file icon for an unknown extension', () => {
    expect(fileKindOf('fotos.zip').label).toBe('Arquivo');
    expect(fileKindOf('planilha.XLSX').label).toBe('Planilha');
  });
});

describe('AzuosFileLinks — address resolved on the click', () => {
  afterEach(() => vi.unstubAllGlobals());

  // feliz
  /* O endereço assinado expira: o clique pede um novo, e a aba aberta no gesto vai até ele. */
  it('asks for a fresh address when opening, and sends the new tab there', async () => {
    const tab = { opener: {}, location: { href: '' }, close: vi.fn() };
    vi.stubGlobal(
      'open',
      vi.fn(() => tab),
    );
    const onResolveUrl = vi.fn(() => Promise.resolve('https://cdn/assinado-agora.pdf'));
    render(<AzuosFileLinks data={FILE} actions={{ onResolveUrl }} />);

    fireEvent.click(screen.getByRole('link', { name: 'Abrir Atestado médico.pdf' }));

    expect(onResolveUrl).toHaveBeenCalledWith('view');
    await waitFor(() => expect(tab.location.href).toBe('https://cdn/assinado-agora.pdf'));
  });

  // triste
  it('tells the screen when the address does not come, and keeps the plain link without it', async () => {
    const onResolveError = vi.fn();
    const failure = new Error('Sem permissão');
    render(
      <AzuosFileLinks
        data={FILE}
        actions={{ onResolveUrl: () => Promise.reject(failure), onResolveError }}
      />,
    );

    fireEvent.click(screen.getByRole('link', { name: 'Baixar Atestado médico.pdf' }));

    await waitFor(() => expect(onResolveError).toHaveBeenCalledWith(failure));
    expect(screen.getByRole('link', { name: 'Baixar Atestado médico.pdf' })).toHaveAttribute(
      'href',
      FILE.downloadUrl,
    );
  });
});

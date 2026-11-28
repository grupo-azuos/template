import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  normalizePersonName,
  personPhotoOf,
  setPeopleDirectory,
  subscribePeopleDirectory,
} from './people-directory.util';

afterEach(() => setPeopleDirectory([]));

describe('people directory', () => {
  // feliz
  it('finds the photo by id, and by the name when the record kept only the name', () => {
    setPeopleDirectory([{ id: 'wq', name: 'Wellington Queiroz', avatarUrl: 'https://cdn/wq.png' }]);

    expect(personPhotoOf({ id: 'wq' })).toBe('https://cdn/wq.png');
    expect(personPhotoOf({ name: '  wellington   QUEIROZ ' })).toBe('https://cdn/wq.png');
  });

  // feliz
  it('finds the photo by the e-mail, also when the record kept the login as the name', () => {
    setPeopleDirectory([
      { id: 'ana', name: 'Ana Luz', email: 'Ana@Empresa.com.br', avatarUrl: 'https://cdn/ana.png' },
    ]);

    expect(personPhotoOf({ email: ' ana@empresa.com.br ' })).toBe('https://cdn/ana.png');
    expect(personPhotoOf({ name: 'ana@empresa.com.br' })).toBe('https://cdn/ana.png');
  });

  // triste
  it('falls back to the name when the e-mail is unknown, and gives nothing for a stranger', () => {
    setPeopleDirectory([
      { id: 'ana', name: 'Ana Luz', email: 'ana@empresa.com.br', avatarUrl: 'https://cdn/ana.png' },
    ]);

    expect(personPhotoOf({ name: 'Ana Luz', email: 'outra@empresa.com.br' })).toBe(
      'https://cdn/ana.png',
    );
    expect(personPhotoOf({ name: 'bia@empresa.com.br' })).toBeNull();
  });

  // feliz
  it('tells whoever listens when the directory changes, until they leave', () => {
    const listener = vi.fn();
    const leave = subscribePeopleDirectory(listener);

    setPeopleDirectory([]);
    leave();
    setPeopleDirectory([]);

    expect(listener).toHaveBeenCalledTimes(1);
  });

  // triste
  it('gives no photo for someone unknown or without a photo', () => {
    setPeopleDirectory([{ id: 'ana', name: 'Ana', avatarUrl: null }]);

    expect(personPhotoOf({ id: 'ana', name: 'Ana' })).toBeNull();
    expect(personPhotoOf({ id: 'x', name: 'Ninguém' })).toBeNull();
    expect(personPhotoOf({})).toBeNull();
    expect(normalizePersonName('Ângela  Souza')).toBe('angela souza');
  });
});

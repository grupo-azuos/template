import { Injectable, UnauthorizedException, type NestMiddleware } from '@nestjs/common';
import { type NextFunction, type Request, type Response } from 'express';

import { hasForwardedHeaders, MOCK_IDENTITY, readForwardedIdentity } from './identity.provider';
import { type RequestUser } from './request-user.type';

/**
 * Autenticação: quem é você. Roda antes de tudo, em toda requisição da API.
 *
 * É middleware, e não guard, de propósito. Guard é sobre PERMISSÃO — ele já recebe a
 * requisição sabendo quem está pedindo. Aqui ainda não se sabe, e resolver identidade dentro
 * de um guard misturaria as duas perguntas num lugar só: a que vale para o sistema inteiro
 * ("tem alguém aí?") e a que muda por rota ("essa pessoa pode isto?").
 *
 * O middleware NÃO deixa passar sem identidade — nem hoje, com o mock. Uma requisição sem
 * ninguém carimbaria `createdBy` vazio, e a pergunta "quem fez isso?" ficaria sem resposta
 * para sempre. Enquanto não há provedor, a identidade é a pessoa fixa do mock; quando houver,
 * ela vem dos cabeçalhos. Não passar nunca foi opção.
 */
/** O caminho onde a shared-api entrega avisos — o mesmo em todo sistema da casa. */
export const SHARED_EVENTS_PATH = '/api/v1/shared-events';

/**
 * As rotas de MÁQUINA do admin-console (`/api/v1/internal/*`, ex.: o catálogo de notificações) —
 * o mesmo prefixo em todo sistema da casa. Quem chega é o servidor do admin-console, sem pessoa;
 * a porta delas é o token de máquina, conferido rota a rota pelo `AdminConsoleMachineGuard`.
 */
export const INTERNAL_PATH_PREFIX = '/api/v1/internal/';

/* Só letra minúscula, número, hífen e barra depois do prefixo: nada de `..`, `%2e` ou `//`, que
   fariam um caminho "interno" desembocar noutra rota já sem a pessoa. */
const INTERNAL_PATH = /^\/api\/v1\/internal\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/;

@Injectable()
export class AuthenticationMiddleware implements NestMiddleware {
  use(request: Request, _response: Response, next: NextFunction): void {
    if (isWithoutPerson(request.method, request.originalUrl?.split('?')[0] ?? '')) return next();
    const identity = readForwardedIdentity(request.headers);

    if (identity) {
      attach(request, identity);

      return next();
    }

    /* Cabeçalho veio e não formou identidade válida: o provedor está mal configurado. Cair
       no mock aqui daria acesso de ADMINISTRADOR a uma requisição que o provedor não soube
       identificar — o furo mais caro que este arquivo pode ter. */
    if (hasForwardedHeaders(request.headers)) {
      throw new UnauthorizedException(
        'A identidade encaminhada está incompleta ou inválida. Fale com quem administra o acesso.',
      );
    }

    if (process.env.NODE_ENV === 'production') {
      throw new UnauthorizedException('Entre pelo Admin Console para continuar.');
    }

    attach(request, MOCK_IDENTITY);

    return next();
  }
}

/**
 * As rotas que passam SEM `user` — as únicas, decididas por quem administra (ver CLAUDE.md):
 *
 * - a saúde (`GET /api/health` e `/ready`), que o orquestrador pergunta;
 * - a entrega de avisos da shared-api (`POST /api/v1/shared-events`). No MVP nenhuma rota atende
 *   esse caminho, e a resposta é 404 ("ainda não recebe", para a shared-api tentar de novo mais
 *   tarde). Ao promover, a rota entra com o guard do token de máquina (skill
 *   `production-standard`); sem ele válido, ela responde 401 e não grava nada;
 * - as rotas de máquina do admin-console (`/api/v1/internal/*`), cada uma com o
 *   `AdminConsoleMachineGuard` — sem o token dele válido, 401.
 *
 * Quem chega por elas é uma MÁQUINA, e sai daqui SEM `user`: nem o mock, nem cabeçalho de
 * identidade que alguém tenha mandado junto.
 */
function isWithoutPerson(method: string, path: string): boolean {
  if (method === 'GET' && ['/api/health', '/api/health/ready'].includes(path)) return true;
  if (method === 'POST' && path === SHARED_EVENTS_PATH) return true;

  return path.startsWith(INTERNAL_PATH_PREFIX) && INTERNAL_PATH.test(path);
}

function attach(request: Request, identity: RequestUser | Omit<RequestUser, never>): void {
  (request as Request & { user?: RequestUser }).user = identity;
}

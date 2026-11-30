import { z } from 'zod';

/**
 * Contrato do ambiente. O processo não sobe com variável errada — falhar na partida é
 * barato; descobrir em produção que a porta estava errada custa um dia.
 *
 * TODO valor tem padrão, de propósito: o template precisa subir com `npm run dev` numa
 * máquina recém-clonada, sem ninguém ter que descobrir antes que existe um `.env` para
 * copiar. Variável nova que NÃO pode ter padrão (uma chave de API, por exemplo) entra aqui
 * sem `.default()` — e aí o processo recusa subir sem ela, dizendo o nome.
 */
export const envSchema = z.object({
  APP_ENV: z.enum(['dev', 'homo', 'prod']).default('dev'),
  /* O nome do app (kebab-case), o mesmo que o `docker/komodo.sh` já calcula e que o admin-console
     usa como slug do sistema: o token de máquina chega para `system:<APP_NAME>`. */
  APP_NAME: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(64)
    .default('template'),
  VALKEY_URL: z
    .url()
    .refine((value) => /^rediss?:\/\//.test(value))
    .optional(),
  /* Namespace do cache: `<app>:<ambiente>` (ex.: `admin-console:homo`). O `:` que separa a chave
     entra no `ValkeyCache`, não no valor. */
  VALKEY_KEY_PREFIX: z
    .string()
    .regex(/^[a-z0-9-]+:[a-z0-9-]+$/)
    .max(128)
    .default('template:development'),
  VALKEY_TIMEOUT_MS: z.coerce.number().int().min(100).max(5000).default(1000),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  ADMIN_CONSOLE_TIMEOUT_MS: z.coerce.number().int().min(500).max(30000).default(4000),
  ADMIN_CONSOLE_CLIENT_SECRET: z.string().min(1).optional(),
  ADMIN_CONSOLE_URL: z.url().optional(),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  API_PORT: z.coerce.number().int().min(1).max(65535).default(3009),
  API_CORS_ORIGIN: z.string().min(1).default('http://localhost:5009'),
  API_LOG_LEVEL: z.enum(['debug', 'log', 'warn', 'error']).default('log'),

  /**
   * O arquivo do SQLite, relativo à pasta `server/`. `:memory:` abre um banco que some quando
   * o processo termina — é o que os testes E2E usam.
   *
   * Vazio é recusado em vez de cair no padrão: `DATABASE_FILE=` no `.env` é quase sempre
   * alguém que apagou o valor sem querer, e abrir um banco novo em silêncio faria parecer que
   * todos os dados sumiram.
   */
  DATABASE_FILE: z
    .string()
    .trim()
    .min(1, 'Informe o caminho do arquivo do banco')
    .default('./data/app.db'),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);
  if (result.success) {
    if (result.data.NODE_ENV === 'production')
      throw new Error(
        'The MVP SQLite provider cannot run in production. Follow the production-standard skill to promote to PostgreSQL.',
      );
    return result.data;
  }

  const details = result.error.issues
    .map((issue) => `  ${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n');

  throw new Error(`Invalid environment. Check .env against .env.example:\n${details}`);
}

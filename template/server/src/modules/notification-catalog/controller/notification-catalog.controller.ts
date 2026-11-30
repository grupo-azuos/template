import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AdminConsoleMachineGuard } from '../../../lib/auth/admin-console-machine.guard';
import { PublishedNotificationCatalogDto } from '../dto/notification-catalog.dto';
import { NotificationCatalogService } from '../service/notification-catalog.service';

/**
 * Rota de MÁQUINA para o admin-console: o catálogo do que este sistema notifica. Não passa pelo
 * login de pessoa (o middleware e o gateway dispensam `/api/v1/internal/*`) — passa pelo token
 * de máquina do admin-console, conferido no `AdminConsoleMachineGuard`.
 */
@ApiTags('Interno · admin-console')
@Controller('internal/notification-catalog')
export class NotificationCatalogController {
  constructor(private readonly service: NotificationCatalogService) {}

  @Get()
  @UseGuards(AdminConsoleMachineGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'O que este sistema notifica, para o admin-console',
    description:
      'Chamada pelo servidor do admin-console com `Authorization: Bearer <JWT>` (EdDSA, emitido por `ADMIN_CONSOLE_URL` para `system:<APP_NAME>`, `sub` `app:admin-console`, escopo `read`), conferido pelo JWKS do admin-console. Cada evento traz a chave, o nome, a descrição e o nível padrão. A lista é a mesma do "O que notificar" do perfil.',
  })
  @ApiOkResponse({ type: PublishedNotificationCatalogDto })
  @ApiUnauthorizedResponse({
    description: 'Sem o token do admin-console, ou token que não confere.',
  })
  catalog(): PublishedNotificationCatalogDto {
    return this.service.published();
  }
}

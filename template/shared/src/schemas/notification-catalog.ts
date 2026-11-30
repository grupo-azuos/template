import { type NotificationSeverity } from './notification.schema';

/**
 * O QUE ESTE SISTEMA NOTIFICA — a ÚNICA lista que cada sistema edita.
 *
 * Dela saem três coisas, e por isso ela é uma só:
 *
 * 1. o catálogo que o admin-console lê pela rota de máquina
 *    (`GET /api/v1/internal/notification-catalog`), para o administrador ligar cada evento aos
 *    contextos do grupo;
 * 2. o "O que notificar" do perfil, onde o administrador do sistema liga, desliga e escolhe o
 *    nível de cada evento;
 * 3. os assuntos que `NotificationsService.notify` aceita (`NotificationTopic`).
 *
 * Duas listas — uma para o perfil, outra para o admin-console — divergiriam na primeira feature
 * nova, e o evento que o administrador ligou lá nunca chegaria aqui.
 *
 * COMO PREENCHER: a chave é `<assunto>.<fato>`, minúscula, com ponto (`ticket.opened`,
 * `permit.expiring`), até 80 letras, e NUNCA muda depois de publicada — os vínculos do
 * admin-console guardam a chave. Para aposentar um evento, tire a linha: o admin-console marca o
 * vínculo como "sumiu do catálogo", sem apagar a configuração. O nível é o padrão enquanto o
 * administrador não escolhe outro (`urgent` abre no meio da tela; `important` abre ao entrar;
 * `normal` é o toast; `info` é a novidade do sininho).
 *
 * Evento novo entra aqui E ganha a chamada de `NotificationsService.notify` no service da
 * feature, depois de gravar. Evento listado que o sistema não dispara é promessa falsa.
 *
 * No template, os dois eventos das Tarefas são o MOLDE da forma (a tarefa de exemplo não tem
 * responsável a quem avisar): o sistema que nasce do template troca pelos eventos dele, e quem
 * tira as Tarefas (`remove-example`) tira estas duas linhas junto. `system.release` fica em
 * todo sistema.
 */
export const NOTIFICATION_CATALOG = {
  'task.created': {
    label: 'Tarefa nova',
    description: 'Alguém cadastrou uma tarefa na lista da equipe.',
    severity: 'normal',
  },
  'task.completed': {
    label: 'Tarefa concluída',
    description: 'Uma tarefa da equipe foi marcada como concluída.',
    severity: 'normal',
  },
  'system.release': {
    label: 'Versão nova do sistema',
    description: 'O sistema foi atualizado — o que mudou.',
    severity: 'info',
  },
} as const satisfies Record<
  string,
  { label: string; description: string; severity: NotificationSeverity }
>;

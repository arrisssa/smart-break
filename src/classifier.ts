import { ActivityState } from './tracker';
import * as vscode from 'vscode';

// Возможные состояния пользователя
export type UserState = 'intensive' | 'idle' | 'long_session' | 'normal';

// Функция, которая определяет состояние на основе данных трекера
export function classifyState(state: ActivityState): UserState {
  const config = vscode.workspace.getConfiguration('smart-break');
  
  // Берем настройки из VS Code
  const idleThresholdMs = (config.get<number>('idleThresholdSeconds') || 300) * 1000;
  const intensiveThreshold = config.get<number>('intensiveEditsThreshold') || 100;

  const now = Date.now();
  const timeSinceLastAction = now - state.lastActivity;

  // 1. Если человек ничего не делает дольше заданного порога (простой)
  if (timeSinceLastAction > idleThresholdMs) {
    return 'idle';
  }

  // 2. Если пора отдохнуть (сработал таймер из Блока 1)
  if (state.shouldBreak) {
    return 'long_session';
  }

  // 3. Если за сессию было очень много правок (интенсивная работа)
  if (state.counters.edits > intensiveThreshold) {
    return 'intensive';
  }

  // 4. Обычное состояние
  return 'normal';
}

// Функция, которая выдает текст уведомления под каждое состояние
export function getNotificationText(state: UserState): string {
  const config = vscode.workspace.getConfiguration('smart-break');
  const breakAfterMinutes = config.get<number>('breakAfterMinutes') || 50;

  switch (state) {
    case 'long_session':
      return `Вы работаете без перерыва уже ${breakAfterMinutes} минут. Самое время размяться и отдохнуть!`;
    case 'idle':
      return 'Вы вернулись! Не забудьте сделать небольшой перерыв перед продолжением.';
    case 'intensive':
      return 'Вы сегодня очень продуктивны, но глазам нужен отдых. Посмотрите в окно 20 секунд.';
    case 'normal':
    default:
      return 'Не забывайте делать перерывы в работе!';
  }
}
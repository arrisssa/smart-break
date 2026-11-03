import * as vscode from 'vscode';
import { Tracker } from './tracker';
import * as classifier from './classifier';
import { StatsManager } from './stats';
import { StatsPanel } from './webview/panel';
import { GitTracker } from './gitTracker';

export function activate(context: vscode.ExtensionContext) {
  console.log('Плагин smart-break активирован!');
  
  // 1. Создаем менеджер статистики и трекер
  const statsManager = new StatsManager(context);
  const tracker = new Tracker(statsManager);
  tracker.start();

  // Запускаем Git-трекер
  const gitTracker = new GitTracker(statsManager);
  gitTracker.start(); // <-- Метод start() асинхронный, но нам не обязательно его ждать

  let lastNotifiedState = 'normal';

  // 2. Каждые 5 секунд проверяем состояние и выводим логи
  const logInterval = setInterval(() => {
    const s = tracker.getState();
    
    const currentState = classifier.classifyState(s);

    if (currentState !== lastNotifiedState) {
      const text = classifier.getNotificationText(currentState);
      
      vscode.window.showInformationMessage(text, 'Отдохнуть', 'Напомнить позже').then(selection => {
        if (selection === 'Отдохнуть') {
          tracker.resetStreak();
          lastNotifiedState = 'normal'; 
          // Считаем, что пользователь взял перерыв
          statsManager.updateToday({ breaksTaken: 1 }); 
          vscode.window.showInformationMessage('Отдых засчитан. Вы молодец!');
        } else if (selection === 'Напомнить позже') {
          vscode.window.showInformationMessage('Хорошо, напомню позже.');
        }
      });
      
      lastNotifiedState = currentState;
    }

    console.log(
      `[SmartBreak] edits=${s.counters.edits} | saves=${s.counters.saves} ` +
      `| active=${(s.counters.activeMs / 1000).toFixed(0)}s ` +
      `| idle=${(s.counters.idleMs / 1000).toFixed(0)}s ` +
      `| state=${currentState}`
    );
  }, 5000);
    // Команда для вывода статистики в консоль
  const showStatsDisposable = vscode.commands.registerCommand('smart-break.showStats', () => {
    const allStats = statsManager.getAllStats();
    console.log('=== СТАТИСТИКА SMART BREAK ===');
    console.log(JSON.stringify(allStats, null, 2));
    vscode.window.showInformationMessage('Статистика выведена в консоль (Developer Tools).');
  });
    // Команда для открытия красивой панели
  const openPanelDisposable = vscode.commands.registerCommand('smart-break.openStatsPanel', () => {
    StatsPanel.createOrShow(context.extensionUri, statsManager);
  });
  
  context.subscriptions.push(openPanelDisposable);
  context.subscriptions.push(showStatsDisposable);
  context.subscriptions.push({
    dispose: () => {
      clearInterval(logInterval);
      tracker.stop();
    }
  });
}

export function deactivate() {}
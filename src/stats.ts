import * as vscode from 'vscode';

// Структура одного дня статистики
export interface DailyStats {
  date: string;          // "2026-10-24"
  activeMs: number;      // время активности
  idleMs: number;        // время простоя
  edits: number;         // правок
  saves: number;         // сохранений
  breaksTaken: number;   // сколько раз нажали "Отдохнуть"
  commits: number; // комитов
}

export class StatsManager {
  private context: vscode.ExtensionContext;
  private stats: Record<string, DailyStats> = {};

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
    // Загружаем сохраненную статистику при старте
    this.stats = this.context.globalState.get<Record<string, DailyStats>>('smartBreakStats', {});
  }

  // Получить сегодняшнюю дату в формате YYYY-MM-DD
  private getTodayKey(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Добавить/обновить статистику за сегодня
  public updateToday(data: Partial<DailyStats>) {
    const today = this.getTodayKey();
    
    // Если за сегодня еще нет записи, создаем пустую
    if (!this.stats[today]) {
      this.stats[today] = {
        date: today,
        activeMs: 0,
        idleMs: 0,
        edits: 0,
        saves: 0,
        breaksTaken: 0,
        commits: 0,
      };
    }

    // Обновляем поля
    if (data.activeMs !== undefined) {
      this.stats[today].activeMs += data.activeMs;
    }
    if (data.idleMs !== undefined) {
      this.stats[today].idleMs += data.idleMs;
    }
    if (data.edits !== undefined) {
      this.stats[today].edits += data.edits;
    }
    if (data.saves !== undefined) {
      this.stats[today].saves += data.saves;
    }
    if (data.breaksTaken !== undefined) {
      this.stats[today].breaksTaken += data.breaksTaken;
    }
        // Для старых записей, где еще не было поля commits
    if (this.stats[today].commits === undefined) {
      this.stats[today].commits = 0;
    }
    if (data.commits !== undefined) {
      this.stats[today].commits += data.commits;
    }
    // Сохраняем в VS Code (globalState)
    this.context.globalState.update('smartBreakStats', this.stats);
  }

  // Получить всю статистику
  public getAllStats(): Record<string, DailyStats> {
    return this.stats;
  }
}
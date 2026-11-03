import * as vscode from 'vscode';
import { StatsManager } from './stats';

export interface Counters {
  edits: number;
  saves: number;
  idleMs: number;
  activeMs: number;
}

export interface ActivityState {
  sessionStart: number;
  lastActivity: number;
  counters: Counters;
  shouldBreak: boolean;
}

export class Tracker {
  private state: ActivityState;
  private timer?: NodeJS.Timeout;
  private disposables: vscode.Disposable[] = [];
  private activeStreakStart = Date.now();
  private statsManager: StatsManager;
  
  private TICK_MS = 5_000; // Тик оставим жестко 5 секунд

  constructor(statsManager: StatsManager) {
	this.statsManager = statsManager;
    this.state = {
      sessionStart: Date.now(),
      lastActivity: Date.now(),
      counters: { edits: 0, saves: 0, idleMs: 0, activeMs: 0 },
      shouldBreak: false,
    };
  }

  // Метод для получения настроек из VS Code
  private getSettings() {
    const config = vscode.workspace.getConfiguration('smart-break');
    return {
      idleThresholdMs: (config.get<number>('idleThresholdSeconds') || 300) * 1000,
      breakAfterMs: (config.get<number>('breakAfterMinutes') || 50) * 60_000,
    };
  }

  public start() {
    this.subscribe();
    this.timer = setInterval(() => this.tick(), this.TICK_MS);
  }

  private tick() {
    const settings = this.getSettings();
    const now = Date.now();
    const sinceLast = now - this.state.lastActivity;

    if (sinceLast > settings.idleThresholdMs) {
      this.state.counters.idleMs += this.TICK_MS;
      this.activeStreakStart = Date.now(); 
      this.state.shouldBreak = false; 
    } else {
      this.state.counters.activeMs += this.TICK_MS;
    }

    this.checkBreak();
    const isIdle = sinceLast > settings.idleThresholdMs;

    // Отправляем данные в менеджер статистики каждые 5 секунд
    this.statsManager.updateToday({
      activeMs: isIdle ? 0 : this.TICK_MS,
      idleMs: isIdle ? this.TICK_MS : 0,
      edits: this.state.counters.edits,
      saves: this.state.counters.saves,
    });

    // Сбрасываем счетчики, так как мы только что их сохранили
    this.state.counters.edits = 0;
    this.state.counters.saves = 0;
  }

  private checkBreak() {
    const settings = this.getSettings();
    const streak = Date.now() - this.activeStreakStart;
    
    if (streak >= settings.breakAfterMs) {
      this.state.shouldBreak = true;
    }
  }

  private subscribe() {
    this.disposables.push(
      vscode.workspace.onDidChangeTextDocument((e) => {
        if (e.contentChanges.length > 0) {
          this.state.counters.edits += e.contentChanges.length;
          this.touch();
        }
      })
    );

    this.disposables.push(
      vscode.workspace.onDidSaveTextDocument(() => {
        this.state.counters.saves += 1;
        this.touch();
      })
    );

    this.disposables.push(
      vscode.window.onDidChangeWindowState((s) => {
        if (s.focused) {
          this.touch();
        }
      })
    );

    this.disposables.push(
      vscode.window.onDidChangeActiveTextEditor(() => {
        this.touch();
      })
    );
  }

  private touch() {
    this.state.lastActivity = Date.now();
  }

  public resetStreak() {
    this.activeStreakStart = Date.now();
    this.state.shouldBreak = false;
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
    }
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }

  public getState() {
    return this.state;
  }
}


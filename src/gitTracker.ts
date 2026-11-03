import * as vscode from 'vscode';
import { StatsManager } from './stats';

export class GitTracker {
  private statsManager: StatsManager;
  private gitExtension: any;

  constructor(statsManager: StatsManager) {
    this.statsManager = statsManager;
  }

  public async start() {
    const gitExt = vscode.extensions.getExtension('vscode.git');
    if (!gitExt) {
      return; // <-- Если не нашли, просто выходим
    }

    this.gitExtension = await gitExt.activate();
    const api = this.gitExtension.getAPI(1);

    api.onDidOpenRepository((repo: any) => {
      this.subscribeToRepo(repo);
    });

    if (api.repositories.length > 0) {
      this.subscribeToRepo(api.repositories[0]);
    }
  }

  private subscribeToRepo(repo: any) {
    let lastCommitTime = repo.state.HEAD?.commitDate?.getTime() || 0;

    repo.state.onDidChange(() => {
      const currentCommitTime = repo.state.HEAD?.commitDate?.getTime() || 0;
      const currentHash = repo.state.HEAD?.commit;

      // Засчитываем коммит, только если он реально новый 
      // (время стало больше, чем было, и хеш не пустой)
      if (currentHash && currentCommitTime > lastCommitTime) {
        lastCommitTime = currentCommitTime;
        this.recordCommit();
      } else if (currentCommitTime < lastCommitTime) {
        // Если время стало меньше (например, переключили ветку на старую),
        // просто обновляем нашу переменную, но не засчитываем коммит
        lastCommitTime = currentCommitTime;
      }
    });
  }
  
  private recordCommit() {
    this.statsManager.updateToday({ commits: 1 });
    console.log('[SmartBreak] Зафиксирован успешный коммит!');
    vscode.window.showInformationMessage('Коммит засчитан в статистику Smart Break!');
  }
}
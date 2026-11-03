import * as vscode from 'vscode';
import { StatsManager } from '../stats';

export class StatsPanel {
  public static currentPanel: StatsPanel | undefined;
  private readonly _panel: vscode.WebviewPanel;
  private _disposables: vscode.Disposable[] = [];

  public static createOrShow(extensionUri: vscode.Uri, statsManager: StatsManager) {
    const column = vscode.window.activeTextEditor
      ? vscode.window.activeTextEditor.viewColumn
      : undefined;

    if (StatsPanel.currentPanel) {
      StatsPanel.currentPanel._panel.reveal(column);
      StatsPanel.currentPanel.update(statsManager);
      return;
    }

    const panel = vscode.window.createWebviewPanel(
      'smartBreakStats',
      'Smart Break: Статистика',
      column || vscode.ViewColumn.One,
      {
        enableScripts: true,
      }
    );

    StatsPanel.currentPanel = new StatsPanel(panel, statsManager);
  }

  private constructor(panel: vscode.WebviewPanel, statsManager: StatsManager) {
    this._panel = panel;
    this.update(statsManager);

    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
  }

  public update(statsManager: StatsManager) {
    this._panel.webview.html = this._getHtmlForWebview(statsManager);
  }

  private _getHtmlForWebview(statsManager: StatsManager) {
    const stats = statsManager.getAllStats();
    const keys = Object.keys(stats).sort().reverse(); // Сортируем по дате (новые сверху)

    // Формируем строки таблицы
    let rows = '';
    for (const key of keys) {
      const s = stats[key];
      const activeMin = Math.floor(s.activeMs / 60000);
      const activeSec = Math.floor((s.activeMs % 60000) / 1000);
      const idleMin = Math.floor(s.idleMs / 60000);
      const idleSec = Math.floor((s.idleMs % 60000) / 1000);

      rows += `
        <tr>
          <td>${s.date}</td>
          <td>${activeMin}м ${activeSec}с</td>
          <td>${idleMin}м ${idleSec}с</td>
          <td>${s.edits}</td>
          <td>${s.saves}</td>
          <td>${s.breaksTaken}</td>
          <td>${s.commits || 0}</td>
        </tr>
      `;
    }

    return `<!DOCTYPE html>
    <html lang="ru">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Статистика</title>
      <style>
        body {
          font-family: var(--vscode-font-family);
          color: var(--vscode-editor-foreground);
          background-color: var(--vscode-editor-background);
          padding: 20px;
        }
        h1 { font-size: 24px; margin-bottom: 20px; }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 10px;
        }
        th, td {
          padding: 10px;
          text-align: left;
          border-bottom: 1px solid var(--vscode-widget-border);
        }
        th {
          background-color: var(--vscode-editor-selectionBackground);
          font-weight: bold;
        }
        tr:hover { background-color: var(--vscode-list-hoverBackground); }
        .empty { text-align: center; color: var(--vscode-disabledForeground); padding: 20px; }
      </style>
    </head>
    <body>
      <h1>Статистика Smart Break</h1>
      <table>
        <thead>
          <tr>
            <th>Дата</th>
            <th>Активное время</th>
            <th>Простой</th>
            <th>Правки</th>
            <th>Сохранения</th>
            <th>Перерывы</th>
            <th>Коммиты</th>
          </tr>
        </thead>
        <tbody>
          ${rows || '<tr><td colspan="7" class="empty">Пока нет данных. Начните работать!</td></tr>'}
        </tbody>
      </table>
    </body>
    </html>`;
  }

  public dispose() {
    StatsPanel.currentPanel = undefined;
    this._panel.dispose();
    while (this._disposables.length) {
      const x = this._disposables.pop();
      if (x) {
        x.dispose();
      }
    }
  }
}
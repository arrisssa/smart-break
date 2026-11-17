import { StatsManager } from './stats';

function makeContext(): any {
  const store: Record<string, any> = {};
  return {
    globalState: {
      get: (key: string, def?: any) => (key in store ? store[key] : def),
      update: (key: string, value: any) => { store[key] = value; return Promise.resolve(); },
    },
  };
}

describe('StatsManager', () => {
  test('стартует пустым', () => {
    const sm = new StatsManager(makeContext());
    expect(Object.keys(sm.getAllStats())).toHaveLength(0);
  });

  test('updateToday создаёт запись за сегодня', () => {
    const sm = new StatsManager(makeContext());
    sm.updateToday({ activeMs: 5000, edits: 3 });
    const stats = sm.getAllStats();
    const keys = Object.keys(stats);
    expect(keys).toHaveLength(1);
    expect(stats[keys[0]].activeMs).toBe(5000);
    expect(stats[keys[0]].edits).toBe(3);
  });

  test('updateToday накапливает значения', () => {
    const sm = new StatsManager(makeContext());
    sm.updateToday({ activeMs: 5000 });
    sm.updateToday({ activeMs: 3000 });
    const day = Object.values(sm.getAllStats())[0];
    expect(day.activeMs).toBe(8000);
  });

  test('коммиты считаются', () => {
    const sm = new StatsManager(makeContext());
    sm.updateToday({ commits: 1 });
    sm.updateToday({ commits: 1 });
    expect(Object.values(sm.getAllStats())[0].commits).toBe(2);
  });

  test('перерывы считаются', () => {
    const sm = new StatsManager(makeContext());
    sm.updateToday({ breaksTaken: 1 });
    expect(Object.values(sm.getAllStats())[0].breaksTaken).toBe(1);
  });
});
import * as classifier from './classifier';
import { ActivityState } from './tracker';
import * as vscode from 'vscode';

const mockVscode = vscode as any;

function makeState(overrides: Partial<ActivityState> = {}): ActivityState {
  return {
    sessionStart: Date.now(),
    lastActivity: Date.now(),
    counters: { edits: 0, saves: 0, idleMs: 0, activeMs: 0 },
    shouldBreak: false,
    ...overrides,
  };
}

beforeEach(() => mockVscode.__resetConfig());

describe('classifyState', () => {
  test('свежее состояние -> normal', () => {
    expect(classifier.classifyState(makeState())).toBe('normal');
  });

  test('давно нет активности -> idle', () => {
    const state = makeState({ lastActivity: Date.now() - 400_000 });
    expect(classifier.classifyState(state)).toBe('idle');
  });

  test('флаг shouldBreak -> long_session', () => {
    const state = makeState({ shouldBreak: true });
    expect(classifier.classifyState(state)).toBe('long_session');
  });

  test('много правок -> intensive', () => {
    const state = makeState();
    state.counters.edits = 150;
    expect(classifier.classifyState(state)).toBe('intensive');
  });
});

describe('getNotificationText', () => {
  test('long_session содержит число минут', () => {
    expect(classifier.getNotificationText('long_session')).toContain('50');
  });
  test('idle возвращает непустую строку', () => {
    expect(classifier.getNotificationText('idle').length).toBeGreaterThan(0);
  });
  test('intensive возвращает непустую строку', () => {
    expect(classifier.getNotificationText('intensive').length).toBeGreaterThan(0);
  });
  test('normal возвращает непустую строку', () => {
    expect(classifier.getNotificationText('normal').length).toBeGreaterThan(0);
  });
});
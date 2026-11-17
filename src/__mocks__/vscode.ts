const configStore: Record<string, any> = {};

export const workspace = {
  getConfiguration: (_section?: string) => ({
    get: <T>(key: string, defaultValue?: T): T | undefined => {
      return key in configStore ? configStore[key] : defaultValue;
    },
  }),
};

export const window = {
  showInformationMessage: jest.fn(),
};

export const extensions = {
  getExtension: jest.fn(),
};

// helpers для тестов
export const __setConfig = (key: string, value: any) => { configStore[key] = value; };
export const __resetConfig = () => { Object.keys(configStore).forEach((k) => delete configStore[k]); };
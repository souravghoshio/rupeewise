const secrets = new Map<string, string>();

export const secretStorage = {
  get: async (name: string) => secrets.get(name) ?? null,
  set: async (name: string, value: string) => void secrets.set(name, value),
  remove: async (name: string) => void secrets.delete(name),
};

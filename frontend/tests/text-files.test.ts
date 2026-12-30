import { beforeEach, expect, it, vi } from 'vitest';

/** Like Expo Go: the picker's copy lands in a folder the project may not read. */
const phone = vi.hoisted(() => ({ os: 'android', readable: true, deleted: [] as string[] }));

const ORIGINAL = 'content://com.google.android.apps.docs.storage/document/1';
const COPY = 'file:///data/user/0/host.exp.exponent/cache/DocumentPicker/1.json';

vi.mock('react-native', () => ({
  Platform: {
    get OS() {
      return phone.os;
    },
  },
}));
vi.mock('expo-sharing', () => ({ shareAsync: vi.fn() }));
vi.mock('expo-document-picker', () => ({
  getDocumentAsync: async (options: { copyToCacheDirectory: boolean }) => ({
    canceled: false,
    assets: [{ uri: options.copyToCacheDirectory ? COPY : ORIGINAL }],
  }),
}));
vi.mock('expo-file-system', () => ({
  Directory: class {},
  Paths: {},
  File: class {
    constructor(readonly uri: string) {}
    async text() {
      if (!phone.readable || (phone.os === 'android' && this.uri === COPY)) {
        throw new Error("Missing 'READ' permission for accessing the file.");
      }
      return 'backup';
    }
    delete() {
      phone.deleted.push(this.uri);
    }
  },
}));

// A relative path, because the '@' path is replaced by a fake for the other tests.
const { pickTextFile } = await import('../services/text-files');

beforeEach(() => {
  Object.assign(phone, { os: 'android', readable: true, deleted: [] });
});

it('reads the chosen file itself on Android and never deletes it', async () => {
  expect(await pickTextFile()).toBe('backup');
  expect(phone.deleted).toEqual([]);
});

it('reads a copy on iOS and removes only the copy', async () => {
  phone.os = 'ios';
  expect(await pickTextFile()).toBe('backup');
  expect(phone.deleted).toEqual([COPY]);
});

it('explains a file that cannot be read', async () => {
  phone.readable = false;
  await expect(pickTextFile()).rejects.toMatchObject({ code: 'file_not_readable' });
});

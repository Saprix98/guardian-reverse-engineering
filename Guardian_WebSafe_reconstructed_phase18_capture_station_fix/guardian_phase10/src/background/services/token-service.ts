import type { StoredUser } from '../../shared/types.js';
import { STORAGE_KEYS } from '../../shared/constants.js';
import { ChromeStorageRepository } from '../../storage/chrome-storage.js';

export class TokenService {
  constructor(private readonly storage: ChromeStorageRepository) {}

  getUser(): Promise<StoredUser | undefined> {
    return this.storage.get<StoredUser>(STORAGE_KEYS.user);
  }

  saveUser(user: StoredUser): Promise<void> {
    return this.storage.set(STORAGE_KEYS.user, user);
  }

  clearUser(): Promise<void> {
    return this.storage.remove(STORAGE_KEYS.user);
  }
}

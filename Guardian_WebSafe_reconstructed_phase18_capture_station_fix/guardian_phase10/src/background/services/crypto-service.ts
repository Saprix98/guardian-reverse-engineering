import sodium from 'libsodium-wrappers-sumo';

export interface KeyBox {
  publicKey: Uint8Array;
  privateKey: Uint8Array;
  publicKeyHex: string;
  privateKeyHex: string;
  publicKeyBase64: string;
  privateKeyBase64: string;
}

/**
 * Exact, named reconstruction of the bundle's libsodium helper.
 *
 * Authentication sends the Curve25519 public key to the server and stores the
 * corresponding private key in the local user record. The same helper also
 * supports the encrypted payload formats present in the bundle, although the
 * WebSocket transport itself currently sends and receives plain JSON frames.
 */
export class CryptoService {
  private static async sodium() {
    await sodium.ready;
    return sodium;
  }

  async createKeyBox(): Promise<KeyBox> {
    const crypto = await CryptoService.sodium();
    const keyPair = crypto.crypto_box_keypair();
    return {
      publicKey: keyPair.publicKey,
      privateKey: keyPair.privateKey,
      publicKeyHex: crypto.to_hex(keyPair.publicKey),
      privateKeyHex: crypto.to_hex(keyPair.privateKey),
      publicKeyBase64: CryptoService.bytesToBase64(keyPair.publicKey),
      privateKeyBase64: CryptoService.bytesToBase64(keyPair.privateKey),
    };
  }

  async encryptFor(
    plaintext: string,
    recipientPublicKeyBase64: string,
    senderPrivateKeyBase64: string,
    nonceSeed = '',
  ): Promise<string> {
    const crypto = await CryptoService.sodium();
    const nonce = await this.generateNonce(nonceSeed);
    const ciphertext = crypto.crypto_box_easy(
      crypto.from_string(plaintext),
      nonce,
      CryptoService.base64ToBytes(recipientPublicKeyBase64),
      CryptoService.base64ToBytes(senderPrivateKeyBase64),
    );
    return CryptoService.bytesToBase64(ciphertext);
  }

  async decryptFrom<T>(
    ciphertextBase64: string,
    senderPublicKeyBase64: string,
    recipientPrivateKeyBase64: string,
    nonceSeed = '',
  ): Promise<T> {
    const crypto = await CryptoService.sodium();
    const plaintext = crypto.crypto_box_open_easy(
      CryptoService.base64ToBytes(ciphertextBase64),
      await this.generateNonce(nonceSeed),
      CryptoService.base64ToBytes(senderPublicKeyBase64),
      CryptoService.base64ToBytes(recipientPrivateKeyBase64),
    );
    return JSON.parse(crypto.to_string(plaintext)) as T;
  }

  async decryptHexMessage(
    messageWithNonceHex: string,
    senderPublicKeyHex: string,
    recipientPrivateKeyHex: string,
  ): Promise<string> {
    const crypto = await CryptoService.sodium();
    const packedMessage = crypto.from_hex(messageWithNonceHex);
    const nonce = packedMessage.slice(0, crypto.crypto_box_NONCEBYTES);
    const ciphertext = packedMessage.slice(crypto.crypto_box_NONCEBYTES);
    const plaintext = crypto.crypto_box_open_easy(
      ciphertext,
      nonce,
      crypto.from_hex(senderPublicKeyHex),
      crypto.from_hex(recipientPrivateKeyHex),
    );
    return crypto.to_string(plaintext);
  }

  async generateNonce(seed = ''): Promise<Uint8Array> {
    const crypto = await CryptoService.sodium();
    return crypto.from_string(
      seed.padEnd(crypto.crypto_secretbox_NONCEBYTES, '#')
        .slice(0, crypto.crypto_secretbox_NONCEBYTES),
    );
  }

  async randomBytes(length: number): Promise<Uint8Array> {
    return (await CryptoService.sodium()).randombytes_buf(length);
  }

  static bytesToBase64(bytes: Uint8Array): string {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }

  static base64ToBytes(value: string): Uint8Array {
    return Uint8Array.from(atob(value), character => character.charCodeAt(0));
  }
}

declare module 'libsodium-wrappers-sumo' {
  export interface SodiumKeyPair {
    publicKey: Uint8Array;
    privateKey: Uint8Array;
    keyType?: string;
  }

  export interface SodiumModule {
    ready: Promise<void>;
    crypto_box_NONCEBYTES: number;
    crypto_secretbox_NONCEBYTES: number;
    crypto_box_keypair(): SodiumKeyPair;
    crypto_box_easy(
      message: Uint8Array,
      nonce: Uint8Array,
      publicKey: Uint8Array,
      privateKey: Uint8Array,
    ): Uint8Array;
    crypto_box_open_easy(
      ciphertext: Uint8Array,
      nonce: Uint8Array,
      publicKey: Uint8Array,
      privateKey: Uint8Array,
    ): Uint8Array;
    from_string(value: string): Uint8Array;
    to_string(value: Uint8Array): string;
    from_hex(value: string): Uint8Array;
    to_hex(value: Uint8Array): string;
    randombytes_buf(length: number): Uint8Array;
  }

  const sodium: SodiumModule;
  export default sodium;
}

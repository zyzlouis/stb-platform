/**
 * 加密工具测试
 */
import { encrypt, decrypt, generateEncryptionKey } from '../src/utils/crypto';

// 设置测试环境变量
process.env.ENCRYPTION_KEY = 'test-encryption-key-for-unit-tests';
process.env.ENCRYPTION_SALT = 'test-salt';

describe('Crypto Utils', () => {
  test('应该能够加密和解密文本', () => {
    const originalText = 'my-secret-api-key-12345';
    const encrypted = encrypt(originalText);
    const decrypted = decrypt(encrypted);

    expect(decrypted).toBe(originalText);
  });

  test('加密后的文本应该与原文不同', () => {
    const originalText = 'my-secret-api-key-12345';
    const encrypted = encrypt(originalText);

    expect(encrypted).not.toBe(originalText);
  });

  test('每次加密应该产生不同的密文（因为使用随机 IV）', () => {
    const originalText = 'my-secret-api-key-12345';
    const encrypted1 = encrypt(originalText);
    const encrypted2 = encrypt(originalText);

    expect(encrypted1).not.toBe(encrypted2);

    // 但解密后应该相同
    expect(decrypt(encrypted1)).toBe(originalText);
    expect(decrypt(encrypted2)).toBe(originalText);
  });

  test('解密无效的密文应该抛出错误', () => {
    expect(() => {
      decrypt('invalid-encrypted-text');
    }).toThrow();
  });

  test('generateEncryptionKey 应该生成 64 字符的十六进制字符串', () => {
    const key = generateEncryptionKey();
    expect(key).toHaveLength(64);
    expect(/^[0-9a-f]+$/.test(key)).toBe(true);
  });
});

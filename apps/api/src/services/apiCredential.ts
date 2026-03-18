/**
 * API 凭证服务
 * 管理交易所 API 凭证的加密存储
 */
import { prisma } from '../utils/prisma';
import { encrypt, decrypt } from '../utils/crypto';


export interface ApiCredentialInput {
  userId: string;
  exchange: string;
  apiKey: string;
  secretKey: string;
  passphrase?: string;
}

export interface ApiCredentialOutput {
  id: string;
  userId: string;
  exchange: string;
  apiKey: string;
  secretKey: string;
  passphrase?: string;
  createdAt: Date;
}

/**
 * 创建 API 凭证（加密存储）
 */
export async function createApiCredential(
  input: ApiCredentialInput
): Promise<ApiCredentialOutput> {
  // 加密敏感信息
  const encryptedApiKey = encrypt(input.apiKey);
  const encryptedSecretKey = encrypt(input.secretKey);
  const encryptedPassphrase = input.passphrase ? encrypt(input.passphrase) : null;

  const credential = await prisma.apiCredential.create({
    data: {
      userId: input.userId,
      exchange: input.exchange,
      apiKey: encryptedApiKey,
      secretKey: encryptedSecretKey,
      passphrase: encryptedPassphrase,
    },
  });

  // 返回时解密
  return {
    id: credential.id,
    userId: credential.userId,
    exchange: credential.exchange,
    apiKey: decrypt(credential.apiKey),
    secretKey: decrypt(credential.secretKey),
    passphrase: credential.passphrase ? decrypt(credential.passphrase) : undefined,
    createdAt: credential.createdAt,
  };
}

/**
 * 获取用户的 API 凭证
 */
export async function getApiCredential(
  userId: string,
  exchange: string
): Promise<ApiCredentialOutput | null> {
  const credential = await prisma.apiCredential.findFirst({
    where: {
      userId,
      exchange,
    },
  });

  if (!credential) {
    return null;
  }

  // 解密后返回
  return {
    id: credential.id,
    userId: credential.userId,
    exchange: credential.exchange,
    apiKey: decrypt(credential.apiKey),
    secretKey: decrypt(credential.secretKey),
    passphrase: credential.passphrase ? decrypt(credential.passphrase) : undefined,
    createdAt: credential.createdAt,
  };
}

/**
 * 创建或更新 API 凭证（upsert）
 */
export async function upsertApiCredential(
  input: ApiCredentialInput
): Promise<void> {
  const encryptedApiKey = encrypt(input.apiKey);
  const encryptedSecretKey = encrypt(input.secretKey);
  const encryptedPassphrase = input.passphrase ? encrypt(input.passphrase) : undefined;

  // 先查找是否已存在
  const existing = await prisma.apiCredential.findFirst({
    where: { userId: input.userId, exchange: input.exchange },
  });

  if (existing) {
    await prisma.apiCredential.update({
      where: { id: existing.id },
      data: {
        apiKey: encryptedApiKey,
        secretKey: encryptedSecretKey,
        passphrase: encryptedPassphrase,
      },
    });
  } else {
    await prisma.apiCredential.create({
      data: {
        userId: input.userId,
        exchange: input.exchange,
        apiKey: encryptedApiKey,
        secretKey: encryptedSecretKey,
        passphrase: encryptedPassphrase,
      },
    });
  }
}

/**
 * 删除 API 凭证
 */
export async function deleteApiCredential(
  userId: string,
  exchange: string
): Promise<boolean> {
  const result = await prisma.apiCredential.deleteMany({
    where: {
      userId,
      exchange,
    },
  });

  return result.count > 0;
}

/**
 * 获取用户所有 API 凭证（不返回 secretKey）
 */
export async function listApiCredentials(userId: string) {
  const credentials = await prisma.apiCredential.findMany({
    where: {
      userId,
    },
    select: {
      id: true,
      exchange: true,
      createdAt: true,
    },
  });

  return credentials;
}

/**
 * 密码验证工具函数
 * 前后端共享验证规则
 */

export interface PasswordValidationResult {
  valid: boolean;
  message: string;
}

/**
 * 验证密码强度
 * 要求：至少8位，包含数字和字母
 */
export function validatePasswordStrength(password: string): PasswordValidationResult {
  if (password.length < 8) {
    return { valid: false, message: '密码至少需要 8 位' };
  }
  if (!/\d/.test(password)) {
    return { valid: false, message: '密码必须包含数字' };
  }
  if (!/[a-zA-Z]/.test(password)) {
    return { valid: false, message: '密码必须包含字母' };
  }
  return { valid: true, message: '' };
}

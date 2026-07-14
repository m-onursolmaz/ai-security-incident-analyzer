/**
 * Standart uygulama hatası. Merkezi error handler tarafından
 * { error: { code, message } } biçiminde JSON'a çevrilir.
 */
export class AppError extends Error {
  constructor(code, message, statusCode = 400) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export default AppError;

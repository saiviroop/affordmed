// src/logger.js
export class Logger {
  constructor(config) {
    this.config = config;
    this.token = null;
    this.baseURL = 'http://20.244.56.144/evaluation-service';
  }

  async authenticate() {
    try {
      const response = await fetch(`${this.baseURL}/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.config)
      });
      
      if (response.ok) {
        const data = await response.json();
        this.token = data.access_token;
        console.log('Logger authenticated successfully');
        return true;
      }
    } catch (error) {
      console.error('Authentication failed:', error);
    }
    return false;
  }

  async log(stack, level, packageName, message) {
    try {
      if (!this.token) {
        await this.authenticate();
      }

      const response = await fetch(`${this.baseURL}/logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify({
          stack,
          level,
          package: packageName,
          message
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log(`[${level.toUpperCase()}] ${message}`);
        return result;
      }
    } catch (error) {
      console.error('Logging failed:', error);
    }
    return null;
  }

  // Convenience methods
  async info(stack, packageName, message) {
    return this.log(stack, 'info', packageName, message);
  }

  async error(stack, packageName, message) {
    return this.log(stack, 'error', packageName, message);
  }

  async warn(stack, packageName, message) {
    return this.log(stack, 'warn', packageName, message);
  }
}

// Global logger instance
let globalLogger = null;

export function initLogger(config) {
  globalLogger = new Logger(config);
  return globalLogger;
}

export async function Log(stack, level, packageName, message) {
  if (globalLogger) {
    return await globalLogger.log(stack, level, packageName, message);
  }
  console.warn('Logger not initialized');
  return null;
}
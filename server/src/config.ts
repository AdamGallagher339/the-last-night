import { lanAddress } from './lan';

export interface Config {
  port: number;
  host: string;
  publicHost: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    port: Number(env.PORT) || 3000,
    host: env.HOST || '0.0.0.0',
    publicHost: env.PUBLIC_HOST || lanAddress() || 'localhost',
  };
}

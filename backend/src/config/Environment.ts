import 'dotenv/config'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_FILE: z.string().min(1).default(fileURLToPath(new URL('../../data/hr-management.sqlite', import.meta.url))),
  CORS_ORIGINS: z.string().optional(),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).optional(),
  TRUST_PROXY_ADDRESSES: z.string().optional(),
  TLS_CERT_FILE: z.preprocess(value => value === '' ? undefined : value, z.string().min(1).optional()),
  TLS_KEY_FILE: z.preprocess(value => value === '' ? undefined : value, z.string().min(1).optional()),
})

const parsedEnvironment = environmentSchema.parse(process.env)
const { HOST, PORT, TLS_CERT_FILE, TLS_KEY_FILE, NODE_ENV } = parsedEnvironment
if (!!TLS_CERT_FILE !== !!TLS_KEY_FILE) throw new Error('Set both TLS_CERT_FILE and TLS_KEY_FILE.')
const localOrigin = `${TLS_CERT_FILE ? 'https' : 'http'}://localhost:${PORT}`
const origins = parsedEnvironment.CORS_ORIGINS ?? (NODE_ENV === 'production'
  ? [localOrigin, localOrigin.replace('localhost', '127.0.0.1')].join(',')
  : 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173')

export const environment = {
  nodeEnv: parsedEnvironment.NODE_ENV,
  host: HOST,
  port: parsedEnvironment.PORT,
  databaseFile: parsedEnvironment.DATABASE_FILE,
  corsOrigins: origins.split(',').map(origin => origin.trim()).filter(Boolean),
  trustProxyHops: parsedEnvironment.TRUST_PROXY_HOPS ?? (NODE_ENV === 'development' ? 1 : 0),
  trustProxyAddresses: (parsedEnvironment.TRUST_PROXY_ADDRESSES ?? '').split(',').map(address => address.trim()).filter(Boolean),
  localOrigin,
  tls: TLS_CERT_FILE && TLS_KEY_FILE ? { cert: TLS_CERT_FILE, key: TLS_KEY_FILE } : undefined,
}

import { environment } from '../../../config/Environment.js'
import { systemModules, type SystemOverview } from '../models/SystemModel.js'

export function getSystemOverview(): SystemOverview {
  return {
    service: 'hrflow-management-system-api',
    version: 'v1',
    environment: environment.nodeEnv,
    modules: systemModules,
  }
}

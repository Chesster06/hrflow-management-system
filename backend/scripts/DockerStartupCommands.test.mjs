import assert from 'node:assert/strict'
import test from 'node:test'
import { createDockerComposeEnvironment, createDockerStartupCommands } from './DockerStartupCommands.mjs'

test('prevents an inherited seed profile from recreating a persistent init container', () => {
  const environment = createDockerComposeEnvironment({ COMPOSE_PROFILES: 'seed', HRFLOW_PORT: '4000' })

  assert.equal(environment.COMPOSE_PROFILES, undefined)
  assert.equal(environment.HRFLOW_PORT, '4000')
})

test('runs the seed container with auto-remove before starting services', () => {
  assert.deepEqual(createDockerStartupCommands(), [
    ['compose', '--profile', 'seed', 'rm', '--force', '--stop', 'database-init'],
    ['compose', '--profile', 'seed', 'run', '--rm', '--build', 'database-init'],
    ['compose', 'up', '--build', '-d'],
    ['compose', 'ps'],
  ])
})

test('stops application services before replacing the Docker database', () => {
  assert.deepEqual(createDockerStartupCommands({ replaceDatabase: true }), [
    ['compose', 'stop', 'hrflow1', 'hrflow2', 'nginx'],
    ['compose', '--profile', 'seed', 'rm', '--force', '--stop', 'database-init'],
    ['compose', '--profile', 'seed', 'run', '--rm', '--build', 'database-init'],
    ['compose', 'up', '--build', '-d'],
    ['compose', 'ps'],
  ])
})

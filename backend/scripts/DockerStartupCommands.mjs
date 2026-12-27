export function createDockerStartupCommands({ replaceDatabase = false } = {}) {
  const commands = []

  if (replaceDatabase) {
    commands.push(['compose', 'stop', 'hrflow1', 'hrflow2', 'nginx'])
  }

  commands.push(
    ['compose', '--profile', 'seed', 'rm', '--force', '--stop', 'database-init'],
    ['compose', '--profile', 'seed', 'run', '--rm', '--build', 'database-init'],
    ['compose', 'up', '--build', '-d'],
    ['compose', 'ps'],
  )

  return commands
}

export function createDockerComposeEnvironment(sourceEnvironment = process.env) {
  const environment = { ...sourceEnvironment }
  for (const key of Object.keys(environment)) {
    if (key.toUpperCase() === 'COMPOSE_PROFILES') delete environment[key]
  }
  return environment
}

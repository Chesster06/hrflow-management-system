import { copyFileSync, existsSync, rmSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { seedDatabase } from './SeedDatabase.mjs'
import { createDockerComposeEnvironment, createDockerStartupCommands } from './DockerStartupCommands.mjs'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const replaceDatabase = process.argv.includes('--replace')
const unknownArguments = process.argv.slice(2).filter(argument => argument !== '--replace')
if (unknownArguments.length) {
  console.error(`Unknown option: ${unknownArguments[0]}`)
  process.exitCode = 2
} else {
  await start()
}

async function start() {
  const sourcePath = join(projectRoot, 'backend', 'data', 'hr-management.sqlite')
  if (!existsSync(sourcePath)) {
    console.error(`Local SQLite database not found: ${sourcePath}`)
    process.exitCode = 1
    return
  }

  const docker = findDocker()
  if (!docker) {
    console.error('Docker Desktop CLI was not found.')
    process.exitCode = 1
    return
  }

  const snapshotName = `.hrflow-docker-seed-${randomUUID()}.sqlite`
  const snapshotPath = join(projectRoot, 'backend', 'data', snapshotName)
  const environment = createDockerComposeEnvironment(process.env)
  const pathKey = Object.keys(environment).find(key => key.toLowerCase() === 'path') ?? 'PATH'
  environment[pathKey] = [dirname(docker), environment[pathKey]].filter(Boolean).join(process.platform === 'win32' ? ';' : ':')
  environment.HRFLOW_SEED_SOURCE = `/source/${snapshotName}`
  environment.HRFLOW_SEED_REPLACE = replaceDatabase ? 'true' : 'false'

  try {
    const envFile = join(projectRoot, '.env')
    if (!existsSync(envFile)) copyFileSync(join(projectRoot, 'docker.env.example'), envFile)

    await seedDatabase({ sourcePath, destinationPath: snapshotPath })
    console.log('Created a temporary, verified SQLite snapshot on the host.')

    for (const arguments_ of createDockerStartupCommands({ replaceDatabase })) {
      runDocker(docker, arguments_, environment)
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  } finally {
    rmSync(snapshotPath, { force: true })
    rmSync(`${snapshotPath}-wal`, { force: true })
    rmSync(`${snapshotPath}-shm`, { force: true })
  }
}

function findDocker() {
  const candidates = process.platform === 'win32'
    ? [
        process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Programs', 'DockerDesktop', 'resources', 'bin', 'docker.exe'),
        process.env.ProgramFiles && join(process.env.ProgramFiles, 'Docker', 'Docker', 'resources', 'bin', 'docker.exe'),
      ].filter(Boolean)
    : ['docker']
  return candidates.find(candidate => candidate === 'docker' || existsSync(candidate))
}

function runDocker(docker, args, environment) {
  const result = spawnSync(docker, args, { cwd: projectRoot, env: environment, stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) {
    throw new Error(`docker ${args.join(' ')} exited with status ${result.status ?? 'unknown'}.`)
  }
}

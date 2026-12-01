import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.DATABASE_FILE = ':memory:'

export async function isolatedApp() {
  const { createApp } = await import('../src/CreateApp.js')
  const { database } = await import('../src/database/Database.js')
  const app = createApp()
  const client = () => request.agent(app).set('X-HRFlow', '1')
  return { app, database, client }
}

export async function testAccounts() {
  const { app, database, client } = await isolatedApp()
  const { hashPassword } = await import('../src/services/Accounts.js')
  const password = 'local-only-test-password'
  const passwordHash = await hashPassword(password)
  database.prepare("INSERT INTO departments(id, code, name) VALUES ('D1','HR','Human Resources')").run()
  database.prepare("INSERT INTO departments(id, code, name) VALUES ('D2','ENG','Engineering')").run()
  async function signIn(id: string, role = 'employee', departmentId = 'D1') {
    const email = id.toLowerCase() + '@example.com'
    database.prepare(`INSERT INTO employees (id,name,email,password_hash,role,department_id,position,employment_type)
      VALUES (?,?,?,?,?,?,?,?)`).run(id, id + ' User', email, passwordHash, role, departmentId, 'Assistant', 'Permanent')
    const account = client()
    await account.post('/api/v1/auth/login').send({ employeeId: id, password }).expect(200)
    return account
  }
  const admin = await signIn('ADMIN', 'admin')
  const employee = await signIn('EMP1')
  const other = await signIn('EMP2', 'employee', 'D2')
  return { admin, employee, other, app, database, client, password }
}

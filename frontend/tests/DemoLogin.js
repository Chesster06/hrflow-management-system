async function loginToDemo(frame) {
  async function waitFor(selector) {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const element = frame.contentDocument?.querySelector(selector)
      if (element) return element
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
    throw new Error('Demo login timed out waiting for ' + selector)
  }

  const loginButton = await waitFor('.login-card button[type="submit"]')
  loginButton.click()
  await waitFor('.sidebar')
}

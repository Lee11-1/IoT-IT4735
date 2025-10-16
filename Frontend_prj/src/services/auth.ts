export type Credentials = {
  email: string
  password: string
}

export async function authenticate(credentials: Credentials): Promise<boolean> {
  const { email, password } = credentials

  await new Promise((resolve) => setTimeout(resolve, 600))

  const isValid = email === 'admin@example.com' && password === 'admin'
  if (isValid) {
    localStorage.setItem('auth_token', 'demo-token')
  } else {
    localStorage.removeItem('auth_token')
  }
  return isValid
}

export function isAuthenticated(): boolean {
  return Boolean(localStorage.getItem('auth_token'))
}

export function logout(): void {
  localStorage.removeItem('auth_token')
}



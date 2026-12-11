import { apiRequest, getStoredToken, setStoredToken } from '../apiClient'

export interface UserPublic {
  id: string
  username: string
  email: string
  full_name: string
  avatar_initials: string
  role: string
  level: number
  xp: number
  streak_days: number
}

export interface TokenResponse {
  access_token: string
  token_type: string
  user: UserPublic
}

export const authService = {
  hasToken: () => Boolean(getStoredToken()),

  me: () => apiRequest<UserPublic>('/auth/me'),

  async login(email: string, password: string): Promise<TokenResponse> {
    const res = await apiRequest<TokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    setStoredToken(res.access_token)
    return res
  },

  async register(payload: {
    username: string
    email: string
    full_name: string
    password: string
  }): Promise<TokenResponse> {
    const res = await apiRequest<TokenResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setStoredToken(res.access_token)
    return res
  },

  logout() {
    setStoredToken(null)
  },
}

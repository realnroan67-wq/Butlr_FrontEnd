import { authRepository } from '../repositories/authRepository'

// Provider selection preserves the same asynchronous contract for HTTP and explicit demo mode.
export const authService = authRepository

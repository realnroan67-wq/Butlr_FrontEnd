import { authRepository } from './authRepository'
// INTEGRATION POINT: Future HTTP adapter preserves these async operations.
// Account state lives in the auth provider; never read private task storage here.
export const adminRepository = {
  snapshot: () => authRepository.adminSnapshot(),
  setStatus: (input) => authRepository.setAccountStatus(input),
}

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
const mocks = vi.hoisted(() => ({
  sendRegistrationCode: vi.fn(),
  register: vi.fn(),
  replace: vi.fn(),
}))
vi.mock('@yuna/core', () => ({
  authApi: {
    sendRegistrationCode: mocks.sendRegistrationCode,
    register: mocks.register,
  },
  toErrorMessage: (e: Error) => e.message,
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ replace: mocks.replace }) }))
vi.mock('vue', async (original) => ({
  ...(await original<typeof import('vue')>()),
  onUnmounted: vi.fn(),
}))
import { useRegister } from './useRegister'
function fill(view: ReturnType<typeof useRegister>) {
  view.email.value = 'new@example.com'
  view.code.value = '123456'
  view.username.value = 'newuser'
  view.password.value = 'Passw0rd!'
  view.confirmPassword.value = 'Passw0rd!'
  view.agreed.value = true
}
describe('registration orchestration', () => {
  beforeEach(() => {
    mocks.sendRegistrationCode.mockReset()
    mocks.register.mockReset().mockResolvedValue('ext-1')
    mocks.replace.mockReset().mockResolvedValue(undefined)
  })
  afterEach(() => vi.useRealTimers())
  it('starts the cooldown only after the code is sent successfully', async () => {
    vi.useFakeTimers()
    mocks.sendRegistrationCode.mockResolvedValueOnce(true)
    const view = useRegister()
    view.email.value = ' new@example.com '
    await view.sendCode()
    expect(mocks.sendRegistrationCode).toHaveBeenCalledWith('new@example.com')
    expect(view.remaining.value).toBe(60)
    expect(view.sendDisabled.value).toBe(true)
    vi.advanceTimersByTime(1000)
    expect(view.remaining.value).toBe(59)
  })
  it('reports a rejected send and keeps the retry button available', async () => {
    mocks.sendRegistrationCode.mockResolvedValueOnce(false)
    const view = useRegister()
    view.email.value = 'new@example.com'
    await view.sendCode()
    expect(view.error.value).toBe('发送未成功，请稍后重试')
    expect(view.remaining.value).toBe(0)
    expect(view.sendDisabled.value).toBe(false)
    expect(view.sending.value).toBe(false)
  })
  it('blocks a mismatched confirmation without calling the backend', async () => {
    const view = useRegister()
    fill(view)
    view.confirmPassword.value = 'Passw0rd?'
    await view.submit()
    expect(view.error.value).toBe('两次输入的密码不一致')
    expect(mocks.register).not.toHaveBeenCalled()
    expect(view.busy.value).toBe(false)
  })
  it('does not submit until the terms are accepted', async () => {
    const view = useRegister()
    fill(view)
    view.agreed.value = false
    await view.submit()
    expect(view.error.value).toBe('请先阅读并同意服务条款和隐私政策')
    expect(mocks.register).not.toHaveBeenCalled()
  })
  it('registers with the backend payload and returns to the login page', async () => {
    const view = useRegister()
    fill(view)
    view.email.value = ' new@example.com '
    await view.submit()
    expect(mocks.register).toHaveBeenCalledWith({
      username: 'newuser',
      email: 'new@example.com',
      password: 'Passw0rd!',
      emailCode: '123456',
    })
    expect(mocks.replace).toHaveBeenCalledWith('/login?registered=1')
    expect(view.password.value).toBe('')
  })
})

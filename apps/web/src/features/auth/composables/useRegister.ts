import { computed, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { authApi, toErrorMessage } from '@yuna/core'

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]+$/
const CODE_PATTERN = /^\d{6}$/
const RESEND_SECONDS = 60

/** 与后端 RegisterRequest 对齐：账号 4~64（字母/数字/下划线/点/短横线），密码 8~64。 */
function validate(name: string, mail: string, pass: string, confirm: string, emailCode: string) {
  if (!mail || mail.length > 128 || !EMAIL_PATTERN.test(mail)) throw new Error('请输入有效邮箱')
  if (!CODE_PATTERN.test(emailCode)) throw new Error('验证码为 6 位数字')
  if (!USERNAME_PATTERN.test(name) || name.length < 4 || name.length > 64)
    throw new Error('用户名为 4~64 位，仅可包含字母、数字、下划线、点和短横线')
  if (pass.length < 8 || pass.length > 64) throw new Error('密码为 8~64 位')
  if (pass !== confirm) throw new Error('两次输入的密码不一致')
}
export function useRegister() {
  const router = useRouter()
  const username = ref('')
  const email = ref('')
  const code = ref('')
  const password = ref('')
  const confirmPassword = ref('')
  const agreed = ref(false)
  const busy = ref(false)
  const sending = ref(false)
  const error = ref('')
  const notice = ref('')
  const remaining = ref(0)
  let timer: ReturnType<typeof setInterval> | undefined
  const sendDisabled = computed(() => sending.value || busy.value || remaining.value > 0)
  onUnmounted(() => clearInterval(timer))
  async function sendCode() {
    if (sendDisabled.value) return
    const mail = email.value.trim()
    if (!mail || mail.length > 128 || !EMAIL_PATTERN.test(mail)) {
      error.value = '请输入有效邮箱'
      return
    }
    sending.value = true
    error.value = ''
    notice.value = ''
    try {
      if (!(await authApi.sendRegistrationCode(mail))) throw new Error('发送未成功，请稍后重试')
      notice.value = '验证码已发送，请查看邮箱'
      remaining.value = RESEND_SECONDS
      clearInterval(timer)
      timer = setInterval(() => {
        remaining.value = Math.max(0, remaining.value - 1)
        if (!remaining.value) clearInterval(timer)
      }, 1000)
    } catch (e) {
      error.value = toErrorMessage(e)
    } finally {
      sending.value = false
    }
  }
  async function submit() {
    if (busy.value) return
    if (!agreed.value) {
      error.value = '请先阅读并同意服务条款和隐私政策'
      notice.value = ''
      return
    }
    busy.value = true
    error.value = ''
    notice.value = ''
    try {
      const emailCode = code.value.trim()
      const name = username.value.trim()
      const mail = email.value.trim()
      validate(name, mail, password.value, confirmPassword.value, emailCode)
      await authApi.register({ username: name, email: mail, password: password.value, emailCode })
      password.value = ''
      confirmPassword.value = ''
      code.value = ''
      await router.replace('/login?registered=1')
    } catch (e) {
      error.value = toErrorMessage(e)
    } finally {
      busy.value = false
    }
  }
  return {
    username,
    email,
    code,
    password,
    confirmPassword,
    agreed,
    busy,
    sending,
    error,
    notice,
    remaining,
    sendDisabled,
    sendCode,
    submit,
  }
}

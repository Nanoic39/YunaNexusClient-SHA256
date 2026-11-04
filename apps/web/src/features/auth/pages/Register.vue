<script setup lang="ts">
import WorkspaceBrand from '../../../app/components/WorkspaceBrand.vue'
import DayNightToggle from '../../../app/components/DayNightToggle.vue'
import { useRegister } from '../composables/useRegister'
const {
  username,
  email,
  code,
  password,
  confirmPassword,
  agreed,
  busy,
  error,
  notice,
  remaining,
  sendDisabled,
  sendCode,
  submit,
} = useRegister()
</script>
<template>
  <div class="login-page">
    <header class="login-topbar">
      <RouterLink to="/" aria-label="返回首页"><WorkspaceBrand /></RouterLink><DayNightToggle />
    </header>
    <main class="login-main">
      <section class="login-card" aria-labelledby="register-title">
        <header class="login-heading">
          <h1 id="register-title">创建你的工作区账户</h1>
          <p>一个账户，连接你的全部工作。</p>
        </header>
        <form class="login-form" @submit.prevent="submit">
          <label class="form-field"
            ><span>邮箱</span
            ><input
              v-model="email"
              class="workspace-input"
              type="email"
              autocomplete="email"
              placeholder="输入你的邮箱"
              required
              maxlength="128"
              :disabled="busy"
          /></label>
          <div class="code-row">
            <label class="form-field"
              ><span>验证码</span
              ><input
                v-model="code"
                class="workspace-input"
                inputmode="numeric"
                autocomplete="one-time-code"
                placeholder="6 位验证码"
                pattern="[0-9]{6}"
                maxlength="6"
                required
                :disabled="busy" /></label
            ><button
              type="button"
              class="workspace-button"
              :disabled="sendDisabled || !email"
              @click="sendCode"
            >
              {{ remaining ? `${remaining}s 后重发` : '发送验证码' }}
            </button>
          </div>
          <label class="form-field"
            ><span>用户名</span
            ><input
              v-model="username"
              class="workspace-input"
              autocomplete="username"
              placeholder="4~64 位，字母、数字、下划线、点或短横线"
              required
              minlength="4"
              maxlength="64"
              :disabled="busy"
          /></label>
          <label class="form-field"
            ><span>密码</span
            ><input
              v-model="password"
              class="workspace-input"
              type="password"
              autocomplete="new-password"
              placeholder="8~64 位密码"
              required
              minlength="8"
              maxlength="64"
              :disabled="busy"
          /></label>
          <label class="form-field"
            ><span>确认密码</span
            ><input
              v-model="confirmPassword"
              class="workspace-input"
              type="password"
              autocomplete="new-password"
              placeholder="再次输入密码"
              required
              minlength="8"
              maxlength="64"
              :disabled="busy"
          /></label>
          <div class="agreement">
            <input
              id="register-agreement"
              v-model="agreed"
              type="checkbox"
              :disabled="busy"
            /><label for="register-agreement"
              >我已阅读并同意 <RouterLink to="/terms">服务条款</RouterLink> 和
              <RouterLink to="/privacy">隐私政策</RouterLink></label
            >
          </div>
          <div class="feedback" aria-live="polite">
            <p v-if="error" class="workspace-error" role="alert">{{ error }}</p>
            <p v-else-if="notice" class="send-notice">{{ notice }}</p>
          </div>
          <button class="workspace-button primary submit-button" :disabled="busy || !agreed">
            {{ busy ? '正在创建…' : '创建账户' }}
          </button>
        </form>
      </section>
      <p class="login-note">已有账户？<RouterLink to="/login">去登录</RouterLink></p>
    </main>
    <footer class="login-footer">YunaNexus · 统一账户</footer>
  </div>
</template>
<style scoped>
.login-page {
  min-height: 100dvh;
  display: grid;
  grid-template-rows: auto 1fr auto;
  background: var(--ws-canvas);
}
.login-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--ws-gap-6) var(--ws-gap-8);
}
.login-main {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--ws-gap-6);
}
.login-card {
  width: min(100%, var(--ws-auth-width));
  padding: var(--ws-auth-padding);
  border: 1px solid var(--ws-line);
  border-radius: var(--ws-radius-lg);
  background: var(--ws-panel);
  box-shadow: var(--ws-shadow);
}
.login-heading {
  margin-bottom: var(--ws-gap-6);
}
.login-heading h1 {
  font-size: var(--ws-font-page);
  font-weight: 600;
  line-height: 1.5;
  margin: 0 0 var(--ws-gap-2);
}
.login-heading p {
  font-size: var(--ws-font-control);
  color: var(--ws-muted);
}
.login-form {
  display: grid;
  gap: var(--ws-gap-4);
}
.form-field {
  display: grid;
  gap: var(--ws-gap-2);
  font-size: var(--ws-font-control);
  color: var(--ws-ink);
}
.form-field > span {
  font-weight: 500;
}
.login-form .workspace-input,
.login-form .workspace-button {
  height: var(--ws-auth-control);
}
.code-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--ws-gap-2);
  align-items: end;
}
.agreement {
  display: flex;
  align-items: flex-start;
  gap: var(--ws-gap-2);
  font-size: var(--ws-font-caption);
  line-height: 1.6;
  color: var(--ws-muted);
}
.agreement input {
  width: var(--ws-gap-4);
  height: var(--ws-gap-4);
  margin: 2px 0 0;
  accent-color: var(--yuna-primary);
}
.feedback {
  min-height: var(--ws-gap-5);
  margin-top: calc(-1 * var(--ws-gap-2));
  font-size: var(--ws-font-caption);
}
.send-notice {
  color: var(--yuna-success);
}
.submit-button {
  width: 100%;
  margin-top: calc(-1 * var(--ws-gap-2));
}
.login-note {
  margin-top: var(--ws-gap-5);
  color: var(--ws-muted);
  font-size: var(--ws-font-caption);
}
.login-note a {
  margin-inline-start: var(--ws-gap-1);
}
.login-footer {
  padding: var(--ws-gap-6);
  color: var(--ws-faint);
  font-size: var(--ws-font-caption);
  text-align: center;
}
@media (max-width: 600px) {
  .login-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--ws-gap-5);
  }
  .login-card {
    padding: var(--ws-gap-6);
  }
  .login-main {
    padding: var(--ws-gap-4);
  }
}
</style>

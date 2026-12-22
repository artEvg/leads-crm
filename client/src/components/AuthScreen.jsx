import { useState } from 'react'
import { toast } from 'react-toastify'
import { authApi } from '../api/client.js'

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isRegisterMode = mode === 'register'

  async function handleSubmit(event) {
    event.preventDefault()

    if (isRegisterMode && password !== confirmPassword) {
      toast.error('Пароли не совпадают')
      return
    }

    setIsSubmitting(true)

    try {
      const data = isRegisterMode
        ? await authApi.register(name.trim(), email, password)
        : await authApi.login(email, password)

      toast.success(isRegisterMode ? 'Администратор успешно создан' : 'Вы успешно вошли в Leads CRM')

      onAuthenticated(data.user)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось выполнить вход')
    } finally {
      setIsSubmitting(false)
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode)
    setPassword('')
    setConfirmPassword('')
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] p-4">
      <section className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold text-[var(--accent)]">Leads CRM</p>
        <h1 className="mt-2 text-2xl font-bold">{isRegisterMode ? 'Создать администратора' : 'Войти в аккаунт'}</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {isRegisterMode
            ? 'Регистрация доступна только для первого администратора.'
            : 'Войдите, чтобы работать с лидами и импортами 2GIS.'}
        </p>

        <div className="mt-6 grid grid-cols-2 rounded-lg bg-[var(--surface-2)] p-1">
          <button
            className={`rounded-md px-3 py-2 text-sm font-medium transition ${
              !isRegisterMode ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm' : 'text-[var(--muted)]'
            }`}
            type="button"
            onClick={() => switchMode('login')}>
            Вход
          </button>
          <button
            className={`rounded-md px-3 py-2 text-sm font-medium transition ${
              isRegisterMode ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm' : 'text-[var(--muted)]'
            }`}
            type="button"
            onClick={() => switchMode('register')}>
            Регистрация
          </button>
        </div>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          {isRegisterMode && (
            <label className="block text-sm font-medium">
              Ваше имя
              <input
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                type="text"
                value={name}
                onChange={event => setName(event.target.value)}
                placeholder="Например, Алексей"
                minLength="2"
                maxLength="120"
                required
              />
            </label>
          )}

          <label className="block text-sm font-medium">
            Email
            <input
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
              type="email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label className="block text-sm font-medium">
            Пароль
            <input
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
              type="password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
              minLength="8"
              required
            />
          </label>

          {isRegisterMode && (
            <label className="block text-sm font-medium">
              Повторите пароль
              <input
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                type="password"
                value={confirmPassword}
                onChange={event => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                minLength="8"
                required
              />
            </label>
          )}

          <button
            className="w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={isSubmitting}>
            {isSubmitting ? 'Подождите...' : isRegisterMode ? 'Создать администратора' : 'Войти'}
          </button>
        </form>
      </section>
    </main>
  )
}

export default AuthScreen

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CheckCircle2, KeyRound, MailCheck } from 'lucide-react';
import { BAYOM_EASE } from '../components/MotionPrimitives';
import { PublicLayout } from '../components/PublicLayout';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../lib/api';
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from '../lib/validation';

function templateReturn(){const n=new URLSearchParams(window.location.search).get('next')||'';return /^\/app\/modelos(?:\?|$)/.test(n)?n:'';}
export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Verifique os campos.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(parsed.data.email, parsed.data.password);
      navigate(templateReturn() || (user.onboardingCompleted ? '/app' : '/app/onboarding'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.28, ease: BAYOM_EASE }}
          className="bayom-glass rounded-3xl p-6 sm:p-8 space-y-6"
        >
          <div>
            <h1 className="font-display text-2xl font-bold text-[#102E24]">Entrar no Bayom</h1>
            <p className="mt-1 text-sm text-[#14251E]/75">
              Acesse suas atividades, sessões ao vivo e relatórios da turma.
            </p>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-[#14251E] mb-1.5">
                E-mail
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="professor@escola.edu.br"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 bg-[#F5F5EB]/40 focus:bg-white text-sm"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="block text-sm font-semibold text-[#14251E]">
                  Senha
                </label>
                <Link to="/recuperar-senha" className="text-xs font-semibold text-[#235C41] hover:underline">
                  Esqueci minha senha
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 bg-[#F5F5EB]/40 focus:bg-white text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-[#235C41] text-white font-semibold text-sm hover:bg-[#102E24] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#14251E]/10 text-center text-sm text-[#14251E]/75">
            Ainda não tem conta?{' '}
            <Link to={'/cadastro'+(templateReturn()?'?next='+encodeURIComponent(templateReturn()):'')} className="font-semibold text-[#235C41] hover:underline">
              Criar conta gratuitamente
            </Link>
          </div>
        </motion.div>
      </div>
    </PublicLayout>
  );
};

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verificationStep, setVerificationStep] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = registerSchema.safeParse({ name, email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Verifique os dados informados.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await register(parsed.data.name, parsed.data.email, parsed.data.password);
      if (res.confirmationRequired) {
        setPassword('');
        setVerificationStep(true);
      } else {
        navigate(templateReturn() || '/app/onboarding');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar conta.');
    } finally {
      setSubmitting(false);
    }
  };


  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.28, ease: BAYOM_EASE }}
          className="bayom-glass rounded-3xl p-6 sm:p-8 space-y-6"
        >
          <AnimatePresence mode="wait">
            {!verificationStep ? (
              <motion.div
                key="register-form"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: BAYOM_EASE }}
                className="space-y-6"
              >
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#102E24]">
                    Criar conta de aplicador
                  </h1>
                <p className="mt-1 text-sm text-[#14251E]/75">
                  Estudantes participam direto pelo PIN e não precisam de cadastro.
                </p>
              </div>

              {error && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reg-name" className="block text-sm font-semibold text-[#14251E] mb-1.5">
                    Nome completo
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Prof. Mariana Alves"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 bg-[#F5F5EB]/40 focus:bg-white text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-sm font-semibold text-[#14251E] mb-1.5">
                    E-mail institucional ou pessoal
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="mariana@escola.edu.br"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 bg-[#F5F5EB]/40 focus:bg-white text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="reg-password" className="block text-sm font-semibold text-[#14251E] mb-1.5">
                    Senha (mínimo 8 caracteres)
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 bg-[#F5F5EB]/40 focus:bg-white text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-lg bg-[#235C41] text-white font-semibold text-sm hover:bg-[#102E24] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Criando conta...' : 'Criar conta gratuitamente'}
                </button>
              </form>

              <p className="text-xs text-[#14251E]/65 leading-relaxed">
                Ao criar sua conta, você concorda com nossos{' '}
                <Link to="/termos" className="underline">Termos de Uso</Link> e{' '}
                <Link to="/privacidade" className="underline">Política de Privacidade</Link>.
              </p>

              <div className="pt-4 border-t border-[#14251E]/10 text-center text-sm text-[#14251E]/75">
                Já possui conta?{' '}
                <Link to={'/entrar'+(templateReturn()?'?next='+encodeURIComponent(templateReturn()):'')} className="font-semibold text-[#235C41] hover:underline">
                  Entrar
                </Link>
              </div>
              </motion.div>
            ) : (
              <motion.div
                key="register-verify"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: BAYOM_EASE }}
                className="space-y-4 text-center"
                role="status"
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#C5E5A0]/50 text-[#235C41]">
                  <MailCheck className="w-7 h-7" />
                </div>
                <h1 className="font-display text-2xl font-bold text-[#102E24]">Confirme seu e-mail</h1>
                <p className="text-sm text-[#14251E]/75">Confira sua caixa de entrada e siga as instruções para confirmar seu cadastro.</p>
                <Link to={'/entrar'+(templateReturn()?'?next='+encodeURIComponent(templateReturn()):'')} className="block w-full rounded-lg bg-[#235C41] px-4 py-3 text-sm font-semibold text-white hover:bg-[#102E24]">Ir para o login</Link>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </PublicLayout>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const busyRef = React.useRef(false);
  const [busy, setBusy] = useState(false);
  const [retryAt, setRetryAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const remaining = Math.max(0, Math.ceil((retryAt - now) / 1000));
  React.useEffect(() => {
    if (!retryAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [retryAt]);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyRef.current || Date.now() < retryAt) return;
    setError(null);
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'E-mail inválido.');
      return;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      const res = await apiRequest<{ message: string }>(
        '/api/auth/forgot-password',
        { method: 'POST', body: JSON.stringify({ email: parsed.data.email }) },
      );
      setEmail(parsed.data.email);
      setRetryAt(Date.now() + 60000);
      setNow(Date.now());
      setMessage(res.message + ' Utilize somente o código do e-mail mais recente.');
      setToken('');
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na solicitação.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyRef.current) return;
    setError(null);
    const parsed = resetPasswordSchema.safeParse({ token, password: newPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Verifique os campos.');
      return;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ ...parsed.data, email: email.trim().toLowerCase() }),
      });
      setMessage(null);
      setNewPassword('');
      setToken('');
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível redefinir a senha.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.28, ease: BAYOM_EASE }}
          className="bayom-glass rounded-3xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center gap-2.5 text-[#235C41]">
            <KeyRound className="w-5 h-5" />
            <h1 className="font-display text-xl font-bold text-[#102E24]">
              Recuperação de senha
            </h1>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
              {error}
            </div>
          )}
          {message && (
            <div className="p-3 rounded-lg bg-[#F5F5EB] border border-[#235C41]/20 text-xs text-[#14251E]">
              {message}
            </div>
          )}

          <AnimatePresence mode="wait">
            {step === 'request' && (
              <motion.form
                key="forgot-request"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: BAYOM_EASE }}
                onSubmit={handleRequest}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-semibold mb-1.5">E-mail da conta</label>
                  <input
                    type="email"
                    disabled={busy}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy || remaining > 0}
                  className="w-full py-3 rounded-lg bg-[#235C41] text-white font-semibold text-sm hover:bg-[#102E24] transition-colors cursor-pointer"
                >
                  {busy ? 'Enviando código...' : remaining > 0 ? 'Aguarde ' + remaining + ' s' : 'Solicitar código de redefinição'}
                </button>
              </motion.form>
            )}

            {step === 'reset' && (
              <motion.form
                key="forgot-reset"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: BAYOM_EASE }}
                onSubmit={handleReset}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-semibold mb-1.5">Código de recuperação (6 dígitos)</label>
                  <input
                    type="text"
                    required
                    value={token}
                    disabled={busy}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    onChange={(e) => setToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">Nova senha</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    maxLength={100}
                    autoComplete="new-password"
                    disabled={busy}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-lg bg-[#235C41] text-white font-semibold text-sm hover:bg-[#102E24] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {busy ? 'Redefinindo...' : 'Redefinir senha'}
                </button>
                <button type="button" disabled={busy || remaining > 0} onClick={() => { setToken(''); setError(null); setMessage(null); setStep('request'); }} className="w-full text-sm text-[#235C41] underline disabled:opacity-50">
                  {remaining > 0 ? 'Solicitar novo código em ' + remaining + ' s' : 'Solicitar novo código'}
                </button>
              </motion.form>
            )}

            {step === 'done' && (
              <motion.div
                key="forgot-done"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2, ease: BAYOM_EASE }}
                className="space-y-4 text-center py-2"
              >
                <CheckCircle2 className="w-10 h-10 text-[#235C41] mx-auto" />
                <p className="text-sm font-semibold text-[#102E24]">
                  Sua senha foi atualizada com sucesso.
                </p>
                <Link
                  to={'/entrar'+(templateReturn()?'?next='+encodeURIComponent(templateReturn()):'')}
                  className="inline-block w-full py-3 rounded-lg bg-[#235C41] text-white font-semibold text-sm"
                >
                  Fazer login
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </PublicLayout>
  );
};

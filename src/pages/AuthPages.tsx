import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, KeyRound, MailCheck } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../lib/api';
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from '../lib/validation';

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
      navigate(user.onboardingCompleted ? '/app' : '/app/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="bg-white rounded-2xl border border-[#14251E]/15 p-6 sm:p-8 space-y-6">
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
            <Link to="/cadastro" className="font-semibold text-[#235C41] hover:underline">
              Criar conta gratuitamente
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};

export const RegisterPage: React.FC = () => {
  const { register, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verificationStep, setVerificationStep] = useState<{
    code: string;
    input: string;
    done: boolean;
  } | null>(null);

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
      if (res.verificationCode) {
        setVerificationStep({
          code: res.verificationCode,
          input: res.verificationCode,
          done: false,
        });
      } else {
        navigate('/app/onboarding');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar conta.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationStep) return;
    setError(null);
    try {
      await apiRequest('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token: verificationStep.input }),
      });
      await refreshUser();
      navigate('/app/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código inválido.');
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="bg-white rounded-2xl border border-[#14251E]/15 p-6 sm:p-8 space-y-6">
          {!verificationStep ? (
            <>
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
                <Link to="/entrar" className="font-semibold text-[#235C41] hover:underline">
                  Entrar
                </Link>
              </div>
            </>
          ) : (
            <form onSubmit={handleConfirmEmail} className="space-y-4">
              <div className="flex items-center gap-2.5 text-[#235C41]">
                <MailCheck className="w-5 h-5" />
                <h1 className="font-display text-xl font-bold text-[#102E24]">
                  Confirme seu e-mail
                </h1>
              </div>
              <p className="text-sm text-[#14251E]/75">
                Geramos um código de confirmação para validar o endereço <strong>{email}</strong>.
              </p>
              {error && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#14251E] mb-1">
                  Código de confirmação
                </label>
                <input
                  type="text"
                  value={verificationStep.input}
                  onChange={(e) =>
                    setVerificationStep({ ...verificationStep, input: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 font-mono text-xs"
                />
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('/app/onboarding')}
                  className="flex-1 py-2.5 rounded-lg border border-[#14251E]/20 text-sm font-semibold text-[#14251E]"
                >
                  Confirmar depois
                </button>
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#235C41] text-white text-sm font-semibold hover:bg-[#102E24]"
                >
                  Validar e seguir
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'E-mail inválido.');
      return;
    }
    try {
      const res = await apiRequest<{ message: string; resetTokenPreview?: string }>(
        '/api/auth/forgot-password',
        { method: 'POST', body: JSON.stringify({ email: parsed.data.email }) },
      );
      setMessage(res.message);
      if (res.resetTokenPreview) setToken(res.resetTokenPreview);
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na solicitação.');
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = resetPasswordSchema.safeParse({ token, password: newPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Verifique os campos.');
      return;
    }
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível redefinir a senha.');
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="bg-white rounded-2xl border border-[#14251E]/15 p-6 sm:p-8 space-y-5">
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

          {step === 'request' && (
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5">E-mail da conta</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-lg bg-[#235C41] text-white font-semibold text-sm hover:bg-[#102E24]"
              >
                Solicitar código de redefinição
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5">Código de recuperação</label>
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5">Nova senha</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-lg bg-[#235C41] text-white font-semibold text-sm hover:bg-[#102E24]"
              >
                Redefinir senha
              </button>
            </form>
          )}

          {step === 'done' && (
            <div className="space-y-4 text-center py-2">
              <CheckCircle2 className="w-10 h-10 text-[#235C41] mx-auto" />
              <p className="text-sm font-semibold text-[#102E24]">
                Sua senha foi atualizada com sucesso.
              </p>
              <Link
                to="/entrar"
                className="inline-block w-full py-3 rounded-lg bg-[#235C41] text-white font-semibold text-sm"
              >
                Fazer login
              </Link>
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
};

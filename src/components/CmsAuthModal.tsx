import { FormEvent, useEffect, useState } from 'react';
import { KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import {
  changeAdminPassword,
  CmsAuthStatus,
  loginAdminAccount,
  setupAdminAccount,
} from '../utils/cmsApi';

interface CmsAuthModalProps {
  isOpen: boolean;
  authStatus: CmsAuthStatus;
  authToken: string | null;
  initialMode?: 'login' | 'change-password';
  onClose: () => void;
  onAuthenticated: (token: string, email: string) => void;
}

export function CmsAuthModal({
  isOpen,
  authStatus,
  authToken,
  initialMode = 'login',
  onClose,
  onAuthenticated,
}: CmsAuthModalProps) {
  const isFirstSetup = !authStatus.isConfigured;
  const isChangePassword =
    Boolean(authToken) && initialMode === 'change-password';

  const [email, setEmail] = useState(authStatus.ownerEmail || 'luinieto17@gmail.com');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setEmail(authStatus.ownerEmail || 'luinieto17@gmail.com');
    setPassword('');
    setConfirmPassword('');
    setCurrentPassword('');
    setErrorMessage(null);
    setSuccessMessage(null);
  }, [isOpen, authStatus.ownerEmail, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (isChangePassword) {
      if (!authToken) return;
      if (password.length < 8) {
        setErrorMessage('La nueva clave debe tener al menos 8 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('La confirmación de la nueva clave no coincide.');
        return;
      }
      setIsSubmitting(true);
      try {
        await changeAdminPassword(authToken, currentPassword, password);
        setSuccessMessage('Tu clave de administradora se actualizó correctamente.');
        setCurrentPassword('');
        setPassword('');
        setConfirmPassword('');
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'No pudimos actualizar la clave.'
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (isFirstSetup) {
      if (password.length < 8) {
        setErrorMessage('Crea una clave de al menos 8 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Las dos claves no coinciden.');
        return;
      }
      setIsSubmitting(true);
      try {
        const result = await setupAdminAccount(email.trim(), password);
        onAuthenticated(result.token, result.email);
        onClose();
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'No pudimos activar tu acceso CMS.'
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!password) {
      setErrorMessage('Ingresa tu clave de administradora.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await loginAdminAccount(email.trim(), password);
      onAuthenticated(result.token, result.email);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Credenciales incorrectas.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33352F]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cms-auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FDFBF6] border border-[#D9C7B4] rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#D9C7B4]/75 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#F1F8F0] border border-[#B6CEB2] text-[#3B5241] flex items-center justify-center shrink-0">
              {isFirstSetup ? (
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              ) : isChangePassword ? (
                <KeyRound className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Lock className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2
                id="cms-auth-title"
                className="font-editorial text-xl font-semibold text-[#2D312C]"
              >
                {isChangePassword
                  ? 'Cambiar clave del CMS'
                  : isFirstSetup
                    ? 'Activar acceso exclusivo CMS'
                    : 'Acceso de administradora'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de acceso"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#D9C7B4] text-[#33352F] hover:bg-[#F4F0E8] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs sm:text-sm text-[#33352F]/80 leading-relaxed">
            {isChangePassword
              ? 'Actualiza la clave privada con la que gestionas los videos y productos de LudoKits.'
              : isFirstSetup
                ? 'Configura tu clave personal por única vez para que solo tú puedas subir y editar videos y productos en LudoKits.'
                : 'Solo la administradora autorizada puede subir, editar o publicar videos y productos.'}
          </p>

          {!isChangePassword && (
            <div>
              <label
                htmlFor="cms-auth-email"
                className="block text-xs font-semibold text-[#2D312C] mb-1.5"
              >
                Correo autorizado
              </label>
              <input
                id="cms-auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
              />
            </div>
          )}

          {isChangePassword && (
            <div>
              <label
                htmlFor="cms-current-password"
                className="block text-xs font-semibold text-[#2D312C] mb-1.5"
              >
                Clave actual
              </label>
              <input
                id="cms-current-password"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="cms-auth-password"
              className="block text-xs font-semibold text-[#2D312C] mb-1.5"
            >
              {isChangePassword
                ? 'Nueva clave (mínimo 8 caracteres)'
                : isFirstSetup
                  ? 'Crea tu clave privada (mínimo 8 caracteres)'
                  : 'Clave de administradora'}
            </label>
            <input
              id="cms-auth-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isFirstSetup || isChangePassword ? 'new-password' : 'current-password'}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
            />
          </div>

          {(isFirstSetup || isChangePassword) && (
            <div>
              <label
                htmlFor="cms-auth-confirm"
                className="block text-xs font-semibold text-[#2D312C] mb-1.5"
              >
                Confirmar clave
              </label>
              <input
                id="cms-auth-confirm"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
              />
            </div>
          )}

          {errorMessage && (
            <p className="text-xs sm:text-sm font-medium text-[#9E4758]" role="alert">
              {errorMessage}
            </p>
          )}

          {successMessage && (
            <p className="text-xs sm:text-sm font-medium text-[#3B5241]" role="status">
              {successMessage}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs sm:text-sm font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-lg transition-colors min-h-[42px] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] disabled:opacity-50 rounded-lg transition-colors min-h-[42px] cursor-pointer"
            >
              {isSubmitting
                ? 'Verificando...'
                : isChangePassword
                  ? 'Guardar nueva clave'
                  : isFirstSetup
                    ? 'Activar CMS'
                    : 'Entrar al CMS'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

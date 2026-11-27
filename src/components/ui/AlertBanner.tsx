import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

export type AlertVariant = 'success' | 'error' | 'info' | 'warning';

interface AlertBannerProps {
  variant: AlertVariant;
  message: string;
  onClose?: () => void;
}

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
};

export function AlertBanner({ variant, message, onClose }: AlertBannerProps) {
  const Icon = ICONS[variant];

  return (
    <div className={`alert alert--${variant}`} role={variant === 'error' ? 'alert' : 'status'}>
      <div className="alert__content">
        <Icon size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
        <span>{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          className="alert__close"
          onClick={onClose}
          aria-label="Fechar mensagem"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

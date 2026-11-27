import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = 'Carregando registros...' }: LoadingStateProps) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <Loader2 size={20} className="spin" />
      <span>{message}</span>
    </div>
  );
}

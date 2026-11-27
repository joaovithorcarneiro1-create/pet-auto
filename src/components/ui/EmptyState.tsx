import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon">
        <Icon size={22} />
      </div>
      <h3 className="empty-state__title">{title}</h3>
      <p className="empty-state__text">{description}</p>
    </div>
  );
}

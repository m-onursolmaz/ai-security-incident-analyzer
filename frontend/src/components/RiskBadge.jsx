import { RISK_LEVEL_LABELS } from '../utils/labels.js';

const RISK_CLASS_MAP = {
  Low: 'risk-badge risk-badge--low',
  Medium: 'risk-badge risk-badge--medium',
  High: 'risk-badge risk-badge--high',
  Critical: 'risk-badge risk-badge--critical',
};

function RiskBadge({ level, size = 'md' }) {
  const className = `${RISK_CLASS_MAP[level] || 'risk-badge'} risk-badge--${size}`;
  const label = RISK_LEVEL_LABELS[level] || level;

  return (
    <span className={className} role="status">
      <span className="risk-badge__dot" aria-hidden="true" />
      Risk Seviyesi: {label} ({level || 'Bilinmiyor'})
    </span>
  );
}

export default RiskBadge;

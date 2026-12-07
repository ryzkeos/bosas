import { APP_NAME } from '../../config/api_config';
import { format_text } from '../../shared/utils/format_text';
import { Icon, type IconName } from '../common/icon';
import { Logo } from '../common/logo';
import { Row } from '../common/row';
import './auth_showcase.css';

interface Feature {
  icon: IconName;
  label: string;
}

const FEATURES: Feature[] = [
  { icon: 'queue', label: 'First in, first out' },
  { icon: 'stethoscope', label: 'One line per doctor' },
  { icon: 'monitor', label: 'Live waiting board' },
];

const PREVIEW = [
  { tag: 'Front', number: 'E-002', name: 'Eman Tan', complaint: 'Blocked nose' },
  { tag: '#2', number: 'E-003', name: 'Faye Uy', complaint: 'Sore throat' },
  { tag: 'Rear', number: 'E-004', name: 'Gina Go', complaint: 'Ear pain' },
];

export function AuthShowcase() {
  return (
    <aside className="auth_showcase" aria-label={`About ${APP_NAME}`}>
      <div className="auth_showcase_brand">
        <Logo size="large" />
        <span className="auth_showcase_name">{APP_NAME}</span>
      </div>
      <div className="auth_showcase_copy">
        <p className="auth_showcase_eyebrow">{format_text('Ear, nose and throat clinic')}</p>
        <h2 className="auth_showcase_headline">{format_text('Call the next patient in line.')}</h2>
        <p className="auth_showcase_text">
          {format_text('Register at the desk, pay at the cashier, and every doctor serves patients in the order they arrived.')}
        </p>
      </div>
      <div className="auth_showcase_stage" aria-hidden="true">
        <div className="auth_showcase_serving">
          <span className="auth_showcase_caption">NOW SERVING</span>
          <span className="auth_showcase_serving_name">E-001 · Dina Lim</span>
          <span className="auth_showcase_caption">Ear pain with DR1</span>
        </div>
        <ol className="plain_list auth_showcase_line">
          {PREVIEW.map((entry, index) => (
            <li className="auth_showcase_box" data-front={index === 0 ? '' : undefined} key={entry.number}>
              <span className="auth_showcase_caption">{entry.tag}</span>
              <span className="auth_showcase_box_number">{entry.number}</span>
              <span>{entry.name}</span>
              <span className="auth_showcase_caption">{entry.complaint}</span>
            </li>
          ))}
        </ol>
      </div>
      <Row as="ul" wrap fill className="auth_showcase_features">
        {FEATURES.map((feature) => (
          <li className="auth_showcase_feature" key={feature.label}>
            <Icon name={feature.icon} />
            <span>{format_text(feature.label)}</span>
          </li>
        ))}
      </Row>
    </aside>
  );
}

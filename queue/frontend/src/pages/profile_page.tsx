import { PageHead } from '../components/common/page_head';
import { Row } from '../components/common/row';
import { AccountForm } from '../modules/profile/account_form';
import { PasswordForm } from '../modules/profile/password_form';
import { ROLE_LABELS } from '../shared/constants/option_labels';
import { use_auth } from '../state/auth_context';
import './profile_page.css';

export function ProfilePage() {
  const { user } = use_auth();
  if (!user) return null;
  return (
    <div className="page_stack">
      <PageHead title="Profile" subtitle={`${ROLE_LABELS[user.role]}${user.doctor ? ` · ${user.doctor.code}` : ''}`} />
      <Row wrap fill equal justify="between" className="profile_cards">
        <AccountForm user={user} />
        <PasswordForm />
      </Row>
    </div>
  );
}

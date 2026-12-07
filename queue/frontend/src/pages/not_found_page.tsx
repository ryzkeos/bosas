import { useNavigate } from 'react-router-dom';
import { Button } from '../components/common/button';
import { EmptyState } from '../components/common/empty_state';

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <EmptyState
      icon="search"
      title="Page Not Found"
      body="This page does not exist. Go back to the dashboard."
      action={
        <Button variant="primary" icon="home" onClick={() => navigate('/')}>
          Go Home
        </Button>
      }
    />
  );
}

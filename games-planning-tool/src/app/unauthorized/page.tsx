//50% or more AI generated
import StatusPage from '@/components/commons/StatusPage';

export default function UnauthorizedPage() {
  return (
    <StatusPage
      code={403}
      title="Unauthorized"
      message="You don’t have permission to view this page."
    />
  );
}

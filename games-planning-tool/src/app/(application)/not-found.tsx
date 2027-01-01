//50% or more AI generated
import StatusPage from '@/components/commons/StatusPage';

export default function NotFound() {
  return (
    <StatusPage
      statusCode={404}
      title="Page not found"
      message="The page you’re looking for doesn’t exist or has been moved."
    />
  );
}

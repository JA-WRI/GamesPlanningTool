//50% or more AI generated
import { CircleMinus } from 'lucide-react';
import StatusPage from '@/components/commons/StatusPage';

export default function ForbiddenPage() {
  return (
    <StatusPage
      statusCode={403}
      icon={
        <CircleMinus className="mx-auto -my-2 size-36 fill-white stroke-dark-burgundy" />
      }
      title="You don’t have access to this page"
      message="Please contact an administrator for help."
    />
  );
}

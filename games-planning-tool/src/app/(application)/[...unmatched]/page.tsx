//50% or more AI generated
import { notFound } from 'next/navigation';

// URLs that match no route would otherwise use Next's root 404, outside this
// layout. Catching them here keeps the header and navigation on screen.
export default function UnmatchedPage() {
  notFound();
}

//50% or more AI generated
import Link from 'next/link';

export default function StatusPage({
  code,
  title,
  message,
}: {
  code: number;
  title: string;
  message: string;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-semibold text-[#B5650D]">{code}</p>
      <h1 className="mt-4 text-2xl font-semibold text-gray-900">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-gray-600">{message}</p>
      <Link
        href="/"
        className="mt-6 rounded-lg bg-gray-800 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
      >
        Back to home
      </Link>
    </main>
  );
}

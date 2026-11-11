import { notFound } from 'next/navigation';
import { NumberLab } from '@/features/number-lab/NumberLab';
export default function MathPreviewPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <NumberLab />;
}

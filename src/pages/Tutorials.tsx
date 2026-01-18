import { PublicLayout } from '@/layouts/PublicLayout';
import { TutorialCenter } from '@/components/tutorials/TutorialCenter';
import { Footer } from '@/components/Footer';

export default function Tutorials() {
  return (
    <PublicLayout>
      <div className="pt-20">
        <TutorialCenter />
      </div>
      <Footer />
    </PublicLayout>
  );
}

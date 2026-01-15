import { TutorialCenter } from '@/components/tutorials/TutorialCenter';
import { Footer } from '@/components/Footer';

export default function Tutorials() {
  return (
    <div className="min-h-screen flex flex-col">
      <TutorialCenter />
      <Footer />
    </div>
  );
}

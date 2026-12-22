import { Link } from 'react-router-dom';
import { LuxuryButton } from '../components/ui/LuxuryButton';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="text-[11px] tracking-[0.26em] text-bronze uppercase">404</p>
      <h1 className="mt-3 font-serif text-4xl font-normal text-obsidian">Page Not Found</h1>
      <p className="mt-3 text-sm text-espresso">
        The editorial page or piece you are looking for is unavailable.
      </p>
      <div className="mt-8">
        <Link to="/">
          <LuxuryButton variant="outline">Return to ACONFLEX</LuxuryButton>
        </Link>
      </div>
    </div>
  );
}

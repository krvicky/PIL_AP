import { Link } from 'react-router-dom';
import { PageHeader } from '../components/ui';

export function NotFound() {
  return (
    <div>
      <PageHeader title="Page not found" subtitle="This route does not exist in the demo." />
      <Link to="/" className="font-semibold text-ta-orange">Back to start</Link>
    </div>
  );
}

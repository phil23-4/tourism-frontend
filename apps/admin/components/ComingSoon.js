import EmptyState from './ui/EmptyState';

export default function ComingSoon({ title, children }) {
  return <EmptyState title={title} description={children} />;
}

export function BrandLoader({ label = 'Loading' }: { label?: string }) {
  return <span className="brand-loader" role="status" aria-label={label}>
    <img className="brand-loading-logo" src="/logo.svg" alt="" />
  </span>;
}

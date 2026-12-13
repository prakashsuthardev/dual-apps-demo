export default function Logo() {
  return (
    <div className="flex items-center gap-2.5 text-lg font-extrabold">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="16" fill="currentColor" opacity=".18" />
        <circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <path d="M12 16.5l3 3 5-6" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Client App
    </div>
  );
}

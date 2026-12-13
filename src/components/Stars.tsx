export function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="stars" aria-label={`${rating} su 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg
          key={i}
          width={size}
          height={size}
          viewBox="0 0 20 20"
          fill={i <= rating ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.4"
          aria-hidden="true"
        >
          <path d="M10 2.5l2.3 4.9 5.2.7-3.8 3.7.9 5.2L10 14.6 5.4 17l.9-5.2L2.5 8.1l5.2-.7z" />
        </svg>
      ))}
    </span>
  );
}

// The mark: a browser window turning into a phone.
export default function Wordmark({ small = false }) {
  return (
    <span className={`wordmark${small ? ' wordmark-sm' : ''}`}>
      <span className="mark" aria-hidden="true">
        <svg viewBox="0 0 30 24" fill="none"><path d="M14 19H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h16a3 3 0 0 1 3 3M2 8.5h13" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><rect x="17.5" y="8" width="11" height="15" rx="2.8" fill="var(--accent)" /></svg>
      </span>
      Reactive
    </span>
  );
}

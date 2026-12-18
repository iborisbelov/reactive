export default function Wordmark({ small = false }) {
  return <span className={`wordmark${small ? ' wordmark-sm' : ''}`}><span className="mark" aria-hidden="true"><i /><b /><i /></span>REACTIVE</span>;
}

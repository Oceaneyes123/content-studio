import Link from "next/link";

export default function NotFound() {
  return <section className="empty"><div><h1>Record not found</h1><p>The record may have been removed or the link may be out of date.</p></div><Link className="button" href="/">Return to overview</Link></section>;
}

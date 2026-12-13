import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Help - SOET Library",
  description: "Help and FAQ for SOET Library users.",
};

export default function HelpPage() {
  return (
    <section className="container py-5">
      <h1 className="h2 mb-3">Help & FAQ</h1>
      <h2 className="h5">How do I borrow a book?</h2>
      <p>Login, open the catalog, find your title, and contact library staff for issue processing.</p>
      <h2 className="h5">I forgot my password</h2>
      <p>Use the Forgot Password link on the login page and follow the reset instructions sent to your email.</p>
      <h2 className="h5">Need support?</h2>
      <p>Reach out to the SOET library desk or your department librarian for access and account help.</p>
    </section>
  );
}

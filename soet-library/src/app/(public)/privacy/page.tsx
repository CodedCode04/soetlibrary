import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy - SoET Library Digital System",
  description: "Read the complete privacy policy of SoET Library. Learn how we protect your personal information and data security measures.",
  keywords: "privacy policy, data protection, SoET Library privacy, user privacy, data security",
};

export default function PrivacyPage() {
  return (
    <div className="container my-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <h1 className="mb-4">Privacy Policy</h1>
          <p className="text-muted">Last updated: April 2026</p>

          <h3 className="mt-5">1. Introduction</h3>
          <p>
            SoET Library (&quot;we&quot;, &quot;us&quot;, &quot;our&quot;, or &quot;the Application&quot;) is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our application, website, and related services.
          </p>

          <h3 className="mt-5">2. Information We Collect</h3>
          <p><strong>Personal Information:</strong></p>
          <ul>
            <li>Email address</li>
            <li>Name</li>
            <li>Phone number</li>
            <li>Educational information (enrollment number, roll number, semester, program)</li>
            <li>Profile information</li>
          </ul>
          <p><strong>Authentication Information:</strong></p>
          <ul>
            <li>Google OAuth credentials (used for single sign-on)</li>
            <li>Password (if using email/password authentication)</li>
          </ul>
          <p><strong>Usage Data:</strong></p>
          <ul>
            <li>IP address</li>
            <li>Browser type</li>
            <li>Pages visited</li>
            <li>Time and date of visit</li>
          </ul>

          <h3 className="mt-5">3. How We Use Your Information</h3>
          <p>We use the collected information for the following purposes:</p>
          <ul>
            <li>Creating and maintaining your account</li>
            <li>Providing library services and book management features</li>
            <li>Sending authentication-related notifications</li>
            <li>Improving our application&apos;s functionality</li>
            <li>Complying with legal obligations</li>
          </ul>

          <h3 className="mt-5">4. Data Storage and Security</h3>
          <p>Your data is securely stored on Supabase, a PostgreSQL-based backend service. We implement industry-standard security measures including:</p>
          <ul>
            <li>SSL/TLS encryption for data in transit</li>
            <li>Secure password hashing</li>
            <li>Role-based access control (RLS) on database</li>
            <li>Regular security updates</li>
          </ul>

          <h3 className="mt-5">5. Third-Party Services</h3>
          <p>We use the following third-party services:</p>
          <ul>
            <li><strong>Google OAuth:</strong> For authentication and single sign-on</li>
            <li><strong>Supabase:</strong> For database and authentication services</li>
            <li><strong>Cloudflare:</strong> For hosting, edge execution, and deployment</li>
          </ul>
          <p>Each service has its own privacy policy. We encourage you to review them.</p>

          <h3 className="mt-5">6. Data Sharing</h3>
          <p>We do not sell, trade, or rent your personal information to third parties. Your data is only shared with:</p>
          <ul>
            <li>University administrators (if applicable)</li>
            <li>Service providers necessary to operate the application</li>
            <li>Legal authorities if required by law</li>
          </ul>

          <h3 className="mt-5">7. Your Rights</h3>
          <p>You have the right to:</p>
          <ul>
            <li>Access your personal data</li>
            <li>Request correction of inaccurate data</li>
            <li>Request deletion of your account and data</li>
            <li>Withdraw consent for data processing</li>
          </ul>
          <p>To exercise these rights, please contact us at the email provided below.</p>

          <h3 className="mt-5">8. Cookies</h3>
          <p>Our application uses session cookies to maintain your login state and provide a better user experience. These cookies are essential for the application to function properly.</p>

          <h3 className="mt-5">9. Changes to This Policy</h3>
          <p>We may update this Privacy Policy from time to time. We will notify you of any material changes by updating the &quot;Last updated&quot; date of this policy.</p>

          <h3 className="mt-5">10. Contact Us</h3>
          <p>If you have questions about this Privacy Policy or our privacy practices, please contact us at:</p>
          <p>
            <strong>SoET Library</strong><br />
            School of Engineering & Technology<br />
            Samrat Vikramaditya Vishwavidyalaya<br />
            Ujjain, India<br />
            Email: <a href="mailto:support@soetlibrary.tech">support@soetlibrary.tech</a>
          </p>
        </div>
      </div>
    </div>
  );
}

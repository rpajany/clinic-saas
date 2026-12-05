import "./globals.css";
import { env } from "@/config/env";

// Root layout: wraps every page in the app.
export const metadata = {
  title: { default: env.appName, template: `%s | ${env.appName}` },
  description: "Multi-clinic, multi-branch clinic management platform.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

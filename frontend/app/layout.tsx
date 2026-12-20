import "@fontsource-variable/inter";
import "./globals.css";
export const metadata = {
  title: "ManthanAI · Data analyst",
  description: "Your Data. Your Questions. Intelligent Insights.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

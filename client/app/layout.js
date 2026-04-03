import "./globals.css";

export const metadata = {
  title: "Port Forward Login",
  description: "Authenticated local website mirroring"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

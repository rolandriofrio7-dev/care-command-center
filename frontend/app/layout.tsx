import type { Metadata } from "next";
import "./globals.css";
import SyntheticIdentityBanner from "../components/SyntheticIdentityBanner";

export const metadata: Metadata = {
  title: "Care Command Center",
  description: "Synthetic-data caregiver-clarity platform — demonstration only.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <SyntheticIdentityBanner />
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";
import "./growth.css";

export const metadata: Metadata = {
  title: "Crystal People | Thoughtful monthly check-ins",
  description: "A calm, clear space for monthly feedback and meaningful growth.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}

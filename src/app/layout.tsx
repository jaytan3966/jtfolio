import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Martian_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "./context/themecontext";
import { Analytics } from "@vercel/analytics/next";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const martian = Martian_Mono({
  variable: "--font-martian",
  subsets: ["latin"],
  display: "swap",
});

const SITE_URL = "https://jaydentan.vercel.app";
const DESCRIPTION =
  "Jayden Tan studies CS at UC Santa Barbara and works on backend and infrastructure. Projects, experience, and the live status of this site.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Jayden Tan",
    template: "%s · Jayden Tan",
  },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Jayden Tan",
    title: "Jayden Tan",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Jayden Tan",
    description: DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#1b1c1b",
};

/*
 * Runs before first paint so the saved theme is applied without a flash.
 * Dark is the default; any other saved choice must be one of the known themes.
 */
const themeScript = `(function(){var d=document.documentElement;try{var t=localStorage.getItem("theme");d.dataset.theme=["light","stripe","visa","unwrap"].indexOf(t)>-1?t:"dark";}catch(e){d.dataset.theme="dark";}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${bricolage.variable} ${martian.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        <ThemeProvider>
          {children}
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  );
}

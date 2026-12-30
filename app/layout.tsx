import type { Metadata } from "next";
import "./globals.css";
import Footer from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { BookingModal } from "@/components/booking-modal";
import { Preloader } from "@/components/Preloader";
import { brand } from "@/lib/data";
import { Toaster } from "sonner";
import { LanguageProvider } from "@/lib/LanguageContext";
import Script from "next/script";
import SolozAiChat from "@/components/SolozAiChat";
import MetaPixel from "@/components/MetaPixel";
import AdSense from "@/components/AdSense";
import AnnouncementTicker from "@/components/AnnouncementTicker";
import FeaturedTripModal from "@/components/FeaturedTripModal";
import { Suspense } from "react";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://wearesoloz.com"),
  title: {
    default: `Best Solo Trips & Budget Tour Packages at Lowest Prices | ${brand.name}`,
    template: `%s | ${brand.name}`
  },
  description:
    "Join the best solo travel community in India. Book curated tour packages, treks, and spiritual journeys at the lowest prices. Travel safe, connect with amazing people, and save money.",
  openGraph: {
    title: `Best Solo Trips & Budget Tour Packages at Lowest Prices | ${brand.name}`,
    description: "Start solo, travel together with India's growing premium travel community. Book best trips at low prices.",
    type: "website",
    images: ["/og-image.jpg"]
  },
  keywords: [
    "best trips at low prices",
    "lowest price tour packages",
    "budget solo travel India",
    "cheap trips",
    "best budget treks",
    "solo travel community India",
    "affordable travel packages",
    "WeAreSoloz",
    "travel solo you are not alone"
  ],
  icons: {
    icon: [
      { url: "/logo.png", type: "image/png" }
    ],
    shortcut: "/logo.png",
    apple: "/logo.png"
  },
  verification: {
    google: "tjLL9S_X5SW4sOj8SuAPEX3Z_v1j_DXVDZtJBtiQEGo"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://ik.imagekit.io" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://api.wearesoloz.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist:wght@300..900&family=Playfair+Display:ital,wght@0,400..700;1,400..700&family=Plus+Jakarta+Sans:ital,wght@0,300..800;1,300..800&family=Urbanist:ital,wght@0,300..900;1,300..900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-white text-[#1c1917]">
        <AdSense />
        {gaId && (
          <>
            <Script
              strategy="lazyOnload"
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            />
            <Script
              id="google-analytics"
              strategy="lazyOnload"
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${gaId}', {
                    page_path: window.location.pathname,
                  });
                `,
              }}
            />
          </>
        )}

        {/* Gooey SVG Filter used by premium buttons */}
        <svg width="0" height="0" className="absolute hidden" colorInterpolationFilters="sRGB">
          <defs>
            <filter id="buttonFilter">
              <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
              <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9" result="buttonFilter" />
              <feComposite in="SourceGraphic" in2="buttonFilter" operator="atop" />
              <feBlend in="SourceGraphic" in2="buttonFilter" />
            </filter>
          </defs>
        </svg>

        <LanguageProvider>
          <Preloader />
          <Navbar />
          {children}
          {/* Footer has already been modified to handle static checks */}
          <Footer />
          <BookingModal />
          <FeaturedTripModal />
          <SolozAiChat />
          <Suspense fallback={null}>
            <MetaPixel />
          </Suspense>
          <Toaster theme="light" richColors closeButton position="bottom-right" />
        </LanguageProvider>
      </body>
    </html>
  );
}

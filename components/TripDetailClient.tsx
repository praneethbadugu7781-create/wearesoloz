"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { 
  Calendar, 
  Clock, 
  Users, 
  MapPin, 
  ArrowRight, 
  Download, 
  CreditCard, 
  MessageCircle, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Star,
  Share2,
  Images,
  Maximize2,
  X,
  Sparkles,
  Check
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import Reveal, { SectionLabel } from "@/components/Reveal";
import TermsModal from "./TermsModal";
import SuccessModal from "./SuccessModal";
import { getOptimizedImageUrl, isUpcomingTrip } from "@/lib/utils";
import { useLanguage } from "@/lib/LanguageContext";
import { submitPayUForm } from "@/lib/payu";
import { jsPDF } from "jspdf";

interface TripDetailClientProps {
  trip: any;
}

function parseItineraryDetails(text: string) {
  if (!text) return [];

  // Check if text has distinct line breaks
  let lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // If entire itinerary description is in one single paragraph without line breaks
  if (lines.length <= 1) {
    // Intelligently split by sentence boundaries while preserving times
    lines = text
      .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
      .map((l) => l.trim())
      .filter(Boolean);
  }

  return lines
    .map((line) => {
      // Remove leading list bullets (- * • > 1. etc.)
      const clean = line.replace(/^[-*•–—>\d.]+\s*/, "").trim();

      // Check if the line explicitly starts with a timestamp (e.g. "06:00 AM - " or "5:30 PM: ")
      const timeMatch = clean.match(/^(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?)\s*[-:–—]?\s*(.+)$/i);
      if (timeMatch) {
        return {
          time: timeMatch[1].trim(),
          content: timeMatch[2].trim()
        };
      }

      return {
        time: null,
        content: clean
      };
    })
    .filter((item) => item.content);
}

const generateBrochurePdf = async (trip: any, locale: string) => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const primaryColor = [234, 88, 12]; // #ea580c (orange)
  const darkColor = [28, 25, 23];     // #1c1917 (dark stone)
  const lightGray = [245, 245, 244];   // #f5f5f4 (light stone background)
  const textColor = [68, 64, 60];      // #44403c (secondary text)

  // --- PAGE 1: COVER PAGE ---
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 10, "F");

  let y = 25;

  try {
    const logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = '/logo.png';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
    });
    doc.addImage(logoImg, 'PNG', 95, y, 20, 20);
    y += 25;
  } catch (e) {
    console.error('Failed to load logo for PDF brochure:', e);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("WeAreSoloz", 105, y + 10, { align: "center" });
    y += 20;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("OFFICIAL TRIP BROCHURE", 105, y, { align: "center" });
  y += 12;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
  const destName = trip.title || `${trip.destination} Expedition`;
  const splitTitle = doc.splitTextToSize(destName, 170);
  doc.text(splitTitle, 105, y, { align: "center" });
  y += (splitTitle.length * 8) + 8;

  doc.setFillColor(lightGray[0], lightGray[1], lightGray[2]);
  doc.rect(15, y, 180, 24, "F");
  doc.setDrawColor(220, 220, 220);
  doc.rect(15, y, 180, 24, "D");

  const duration = trip.duration || "N/A";
  const price = trip.price || "Contact for Price";

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("TRIP DURATION", 45, y + 8, { align: "center" });
  doc.text("TRIP PRICE", 135, y + 8, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
  doc.text(duration, 45, y + 16, { align: "center" });
  doc.text(price, 135, y + 16, { align: "center" });
  y += 38;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("ABOUT THIS TRIP", 15, y);
  
  y += 8;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  
  const aboutText = trip.description || "Join WeAreSoloz on a spectacular curated trip.";
  const splitAbout = doc.splitTextToSize(aboutText, 180);
  doc.text(splitAbout, 15, y, { lineHeightFactor: 1.35 });

  doc.setFillColor(lightGray[0], lightGray[1], lightGray[2]);
  doc.rect(0, 272, 210, 25, "F");
  
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
  doc.text("WeAreSoloz Solo Travel Community", 15, 279);
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.text("WhatsApp: +91 99660 85310  |  Email: wearesoloz@gmail.com  |  Web: wearesoloz.com", 15, 284);

  // --- PAGE 2: DETAILS & ITINERARY ---
  doc.addPage();
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 8, "F");

  y = 20;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
  doc.text("WeAreSoloz", 15, y);
  doc.setFontSize(8);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.text(`${destName} - Detailed Itinerary`, 15, y + 4.5);
  y += 12;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("DETAILED ITINERARY", 15, y);
  y += 6;

  const checkPageLimit = (neededHeight: number) => {
    if (y + neededHeight > 265) {
      doc.addPage();
      y = 15;
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(0, 0, 210, 4, "F");
      y += 8;
    }
  };

  const itinerary = trip.itinerary || [];
  if (itinerary.length > 0) {
    itinerary.forEach((item: any, index: number) => {
      checkPageLimit(30);
      
      doc.setFillColor(lightGray[0], lightGray[1], lightGray[2]);
      doc.rect(15, y - 5, 180, 8, "F");
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      const dayLabel = item.day || `Day ${index + 1}`;
      doc.text(dayLabel.toUpperCase(), 18, y);

      doc.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
      doc.text(item.title || "Explorer Schedule", 40, y);

      y += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);

      const parsedLines = parseItineraryDetails(item.description);
      if (parsedLines.length > 0) {
        parsedLines.forEach((line: any) => {
          const displayContent = line.time ? `[${line.time}]  ${line.content}` : line.content;
          const splitContent = doc.splitTextToSize(displayContent, 170);
          
          checkPageLimit(splitContent.length * 5 + 4);
          
          doc.setFillColor(200, 200, 200);
          doc.circle(20, y - 1, 0.7, "F");
          doc.text(splitContent, 24, y, { lineHeightFactor: 1.25 });
          y += (splitContent.length * 4.5) + 2.5;
        });
      } else {
        const splitDesc = doc.splitTextToSize(item.description || "Schedule details pending.", 170);
        doc.text(splitDesc, 20, y);
        y += (splitDesc.length * 4.5) + 2;
      }
      y += 4;
    });
  }

  y += 4;

  checkPageLimit(45);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("WHAT'S INCLUDED", 15, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);

  const inclusions = trip.inclusions || [];
  if (inclusions.length > 0) {
    inclusions.forEach((inc: string) => {
      checkPageLimit(8);
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.circle(18, y - 1, 0.8, "F");
      const splitInc = doc.splitTextToSize(inc, 170);
      doc.text(splitInc, 22, y);
      y += (splitInc.length * 4.5) + 1;
    });
  }

  y += 6;

  checkPageLimit(35);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("WHAT'S EXCLUDED", 15, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);

  const exclusions = [
    "Train tickets, flight tickets, or personal transit to the starting point.",
    "Lunch on all days (unless specifically mentioned).",
    "Personal expenses (shopping, tips, mineral water, beverages, etc.).",
    "Any entry fees, activity costs, or permits not explicitly listed in inclusions."
  ];

  exclusions.forEach((exc: string) => {
    checkPageLimit(8);
    doc.setFillColor(150, 150, 150);
    doc.circle(18, y - 1, 0.8, "F");
    const splitExc = doc.splitTextToSize(exc, 170);
    doc.text(splitExc, 22, y);
    y += (splitExc.length * 4.5) + 1;
  });

  y += 8;

  checkPageLimit(30);
  doc.setFillColor(254, 243, 199);
  doc.rect(15, y - 5, 180, 20, "F");
  doc.setDrawColor(251, 191, 36);
  doc.rect(15, y - 5, 180, 20, "D");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(180, 83, 9);
  doc.text("⚠️ IMPORTANT TRAVEL & TRANSPORTATION POLICY", 18, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(120, 53, 4);
  const policyText = "Please note that train tickets and flight tickets are not included in the trip cost. All travelers must reach the designated meeting point in the starting city by themselves. Akhil will communicate the exact starting location and meeting details prior to the trip departure.";
  const splitPolicy = doc.splitTextToSize(policyText, 172);
  doc.text(splitPolicy, 18, y + 4.5, { lineHeightFactor: 1.25 });

  y += 22;

  checkPageLimit(15);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("Ready to Join Us?", 15, y);
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.text("Contact Akhil on WhatsApp (+91 99660 85310) or book via wearesoloz.com.", 15, y + 4.5);

  const filename = `${trip.destination.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-brochure.pdf`;
  doc.save(filename);
};
const formatDate = (dateStr: string | Date | undefined) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

export default function TripDetailClient({ trip }: TripDetailClientProps) {
  const router = useRouter();
  const { t, locale } = useLanguage();
  const [form, setForm] = useState({ full_name: "", mobile: "", email: "", travelers: 1, message: "", age: "", bloodGroup: "" });
  const [submitting, setSubmitting] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [waUrl, setWaUrl] = useState("");
  const isCompletedTrip = Boolean(trip.isCompleted) || !isUpcomingTrip(trip);
  const [bookingAction, setBookingAction] = useState<"payu" | "whatsapp">("payu");
  const [completedShowcase, setCompletedShowcase] = useState<{
    recap: string;
    completedPhotos: { url: string; caption?: string; author?: string }[];
    reviews: any[];
    isCommunityFallback: boolean;
    averageRating: number;
    totalReviews: number;
  } | null>(null);

  useEffect(() => {
    if (!isCompletedTrip || !trip._id) return;
    let active = true;
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
    fetch(`${API_URL}/trips/${trip._id}/completed-showcase`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setCompletedShowcase(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isCompletedTrip, trip._id]);

  const batches = (trip.batches || []).filter((b: any) => b && (b.startDate || b.endDate));
  const [selectedBatch, setSelectedBatch] = useState<any>(() => (batches.length > 0 ? batches[0] : null));

  // Auto-scroll image slider states
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  const extraCompletedUrls = (completedShowcase?.completedPhotos || []).map((p) => p.url);
  const gallery = Array.from(new Set([trip.image, ...(trip.images || []), ...extraCompletedUrls].filter(Boolean)));

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      if (navigator.share) {
        navigator.share({
          title: trip.title || `${trip.destination} Expedition`,
          text: `Explore ${trip.title || trip.destination} with WeAreSoloZ!`,
          url: window.location.href
        }).catch(() => {});
      } else {
        navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        toast.success(locale === "te" ? "ట్రిప్ లింక్ కాపీ చేయబడింది!" : locale === "hi" ? "ट्रिप लिंक कॉपी हो गया!" : "Trip link copied to clipboard!");
        setTimeout(() => setCopied(false), 2000);
      }
    }
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight") setLightboxIndex((prev) => (prev + 1) % gallery.length);
      if (e.key === "ArrowLeft") setLightboxIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
    };
    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "auto";
    };
  }, [lightboxOpen, gallery.length]);

  useEffect(() => {
    if (gallery.length <= 1) return;
    const interval = setInterval(() => {
      setActiveImageIndex((prev) => (prev + 1) % gallery.length);
    }, 4500); // Cycle every 4.5 seconds
    return () => clearInterval(interval);
  }, [gallery.length]);

  useEffect(() => {
    import("@/lib/fpixel").then((pixel) => {
      pixel.trackEvent("ViewContent", {
        content_name: trip.title || `${trip.destination} Expedition`,
        content_category: trip.category || "Adventure",
        value: parseFloat(trip.price?.toString().replace(/[^0-9.]/g, "")) || 0,
        currency: "INR"
      });
    });
  }, [trip]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd || gallery.length <= 1) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe) {
      setActiveImageIndex((prev) => (prev + 1) % gallery.length);
    }
    if (isRightSwipe) {
      setActiveImageIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
    }
    setTouchStart(null);
    setTouchEnd(null);
  };

  const submit = async (e?: React.FormEvent, action: "payu" | "whatsapp" = "payu") => {
    if (e) e.preventDefault();
    setBookingAction(action);

    if (!form.full_name || form.full_name.length < 2) {
      toast.error(locale === "te" ? "దయచేసి మీ పూర్తి పేరును నమోదు చేయండి (కనీసం 2 అక్షరాలు)" : locale === "hi" ? "कृपया अपना पूरा नाम दर्ज करें (कम से कम 2 अक्षर)" : "Please enter your full name (minimum 2 characters)");
      return;
    }
    const ageNum = Number(form.age);
    if (!form.age || isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
      toast.error(locale === "te" ? "దయచేసి సరైన వయస్సును నమోదు చేయండి (18 లేదా అంతకంటే ఎక్కువ)" : locale === "hi" ? "कृपया एक मान्य आयु दर्ज करें (18 या उससे अधिक)" : "Please enter a valid age (18 or older)");
      return;
    }
    if (!form.bloodGroup) {
      toast.error(locale === "te" ? "దయచేసి మీ రక్త గ్రూపును ఎంచుకోండి" : locale === "hi" ? "कृपया अपना रक्त समूहं चुनें" : "Please select your blood group");
      return;
    }
    const phoneRegex = /^[+]?[0-9\s\-]{7,15}$/;
    if (!form.mobile || !phoneRegex.test(form.mobile.trim())) {
      toast.error(locale === "te" ? "దయచేసి సరైన మొబైల్ నంబర్ నమోదు చేయండి" : locale === "hi" ? "कृपया एक मान्य मोबाइल नंबर दर्ज करें" : "Please enter a valid 10-digit mobile number (e.g. +91 9966085310)");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!form.email || !emailRegex.test(form.email.trim())) {
      toast.error(locale === "te" ? "దయచేసి సరైన ఈమెయిల్ చిరునామాను నమోదు చేయండి" : locale === "hi" ? "कृपया एक मान्य ईमेल पता दर्ज करें" : "Please enter a valid email address (e.g. name@example.com)");
      return;
    }
    setShowTerms(true);
  };

  const handleActualSubmit = async () => {
    setShowTerms(false);
    setSubmitting(true);

    if (bookingAction === "payu") {
      await handlePayUCheckout();
    } else {
      await handleWhatsAppInquirySubmit();
    }
  };

  const handlePayUCheckout = async () => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
      const rawPrice = selectedBatch?.price || trip.price || "1";
      const parsed = parseFloat(rawPrice.toString().replace(/[^0-9.]/g, ""));
      const unitPrice = (!isNaN(parsed) && parsed > 0) ? parsed : 1;

      // 1. Create PayU payment order & hash on backend
      const orderRes = await fetch(`${API_URL}/payment/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId: trip._id || trip.id,
          tripTitle: trip.title || trip.destination,
          tripSlug: trip.slug || "",
          destination: trip.destination,
          customerName: form.full_name.trim(),
          customerEmail: form.email.trim(),
          customerMobile: form.mobile.trim(),
          age: Number(form.age),
          bloodGroup: form.bloodGroup,
          travelers: form.travelers,
          selectedBatch: selectedBatch || null,
          amount: unitPrice
        })
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.hash) {
        throw new Error(orderData.error || "Could not generate PayU payment order");
      }

      // 2. Submit PayU Hosted Checkout Form
      submitPayUForm(orderData);
    } catch (error: any) {
      setSubmitting(false);
      console.error("PayU Checkout Error:", error);
      toast.error(error.message || "Failed to initiate payment");
    }
  };

  const handleWhatsAppInquirySubmit = async () => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
      const batchDetailStr = selectedBatch
        ? `Selected Batch: ${selectedBatch.label || `${formatDate(selectedBatch.startDate)} to ${formatDate(selectedBatch.endDate)}`}`
        : "";

      const fullMsg = `Trip booking request for: "${trip.title || trip.destination}" (${trip.duration}). ${batchDetailStr ? `${batchDetailStr}. ` : ""}Travellers: ${form.travelers}. Additional Message: ${form.message}`;

      const res = await fetch(`${API_URL}/contacts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.full_name,
          mobile: form.mobile,
          email: form.email,
          age: Number(form.age),
          bloodGroup: form.bloodGroup,
          destination: trip.destination,
          message: fullMsg
        })
      });

      if (!res.ok) {
        throw new Error("API error");
      }

      // Open WhatsApp chat prefilled with booking data
      const waText = encodeURIComponent(`Hi WeAreSoloz, my name is ${form.full_name}.\nAge: ${form.age}\nBlood Group: ${form.bloodGroup}\nMobile: ${form.mobile}\nEmail: ${form.email}\nI want to book a seat for the trip: "${trip.title || trip.destination}" (${trip.duration}).\n${batchDetailStr ? `${batchDetailStr}\n` : ""}Travellers: ${form.travelers}.\nMessage: ${form.message}`);
      const generatedWaUrl = `https://wa.me/919966085310?text=${waText}`;
      setWaUrl(generatedWaUrl);
      window.open(generatedWaUrl, "_blank");

      // Track conversion metrics
      import("@/lib/fpixel").then((pixel) => {
        pixel.trackEvent("Lead", {
          content_name: trip.title || trip.destination,
          content_category: trip.category || "Adventure",
          value: parseFloat(trip.price?.toString().replace(/[^0-9.]/g, "")) || 0,
          currency: "INR"
        });
      });

      import("@/lib/fpixel").then((pixel) => {
        pixel.trackEvent("Contact", {
          content_name: "WhatsApp Booking Redirect",
          content_category: trip.title || trip.destination
        });
      });

      setForm({ full_name: "", mobile: "", email: "", travelers: 1, message: "", age: "", bloodGroup: "" });
      setShowSuccess(true);
    } catch (e) {
      toast.error("Couldn't send. Please try again.");
    }
    setSubmitting(false);
  };

  const formattedDate = trip.destination?.toLowerCase().includes("sabarimala")
    ? (locale === "te" ? "ప్రతి నెల" : locale === "hi" ? "हर महीने" : "Every Month")
    : (trip.date
      ? new Date(trip.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : "TBA");

  const seatsVal = trip.seats ?? trip.seats_available ?? "—";

  return (
    <div data-testid="trip-detail-page" className="bg-white min-h-screen text-[#1c1917]">
      {/* Editorial Luxury Header & Visual Showcase */}
      <header className="max-w-7xl mx-auto px-6 md:px-10 pt-28 sm:pt-32 pb-4">
        {/* Navigation Breadcrumb & Social Share */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href="/upcoming-trips"
              className="font-medium text-stone-500 hover:text-stone-900 transition-colors flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>{locale === "te" ? "అన్ని ట్రిప్పులు" : locale === "hi" ? "सभी यात्राएं" : "Upcoming Trips"}</span>
            </Link>
            <span className="text-stone-300">/</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200/90 text-[#ea580c] text-[10.5px] font-bold uppercase tracking-[0.18em]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ea580c]" />
              <span>{trip.destination}</span>
            </span>
            {trip.category && (
              <span className="px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[10.5px] font-medium tracking-wide">
                {trip.category}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-stone-200/90 text-stone-700 text-xs font-semibold hover:bg-stone-50 hover:border-stone-300 transition-all shadow-2xs active:scale-95 cursor-pointer"
            title="Share this trip"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5 text-stone-500" />}
            <span>{copied ? "Copied Link!" : "Share Trip"}</span>
          </button>
        </div>

        {/* Majestic Playfair Editorial Title */}
        <h1 className="font-display text-3xl sm:text-5xl md:text-6xl lg:text-[4.25rem] font-medium tracking-[-0.02em] leading-[1.08] text-stone-900 max-w-5xl">
          {trip.title || `${trip.destination} Expedition`}
        </h1>

        {/* Quick Meta Stats Chips */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-6 mt-4 text-xs sm:text-sm text-stone-600 font-sans font-medium">
          <span className="flex items-center gap-1.5 text-stone-900 font-semibold">
            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
            4.9 <span className="text-stone-500 font-normal">(Community Verified)</span>
          </span>
          <span className="text-stone-300">•</span>
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#ea580c]" />
            <span>{trip.duration || "5 Days / 4 Nights"}</span>
          </span>
          <span className="text-stone-300">•</span>
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#ea580c]" />
            <span>{trip.state ? `${trip.destination}, ${trip.state}` : trip.destination}</span>
          </span>
        </div>

        {/* Curated Bento Visual Showcase */}
        {gallery.length >= 3 ? (
          /* Desktop Multi-Photo Bento Showcase */
          <div className="hidden md:grid grid-cols-12 gap-3.5 h-[480px] lg:h-[540px] rounded-3xl overflow-hidden mt-6 relative shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-stone-200/80 bg-stone-100">
            {/* Primary Cinematic Shot */}
            <div
              onClick={() => openLightbox(0)}
              className="col-span-8 relative h-full overflow-hidden cursor-pointer group"
            >
              <img
                src={getOptimizedImageUrl(gallery[0], 1400)}
                alt={`${trip.title} Featured View`}
                className="w-full h-full object-cover group-hover:scale-[1.025] transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
              <div className="absolute bottom-4 left-4 z-10 flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[11px] font-semibold tracking-wide border border-white/10 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-[#ea580c]" />
                  <span>Featured View</span>
                </span>
              </div>
            </div>

            {/* Side Preview Stack */}
            <div className="col-span-4 grid grid-rows-2 gap-3.5 h-full">
              <div
                onClick={() => openLightbox(1)}
                className="relative h-full overflow-hidden cursor-pointer group rounded-2xl"
              >
                <img
                  src={getOptimizedImageUrl(gallery[1], 800)}
                  alt={`${trip.title} Preview 1`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
              </div>

              <div
                onClick={() => openLightbox(2)}
                className="relative h-full overflow-hidden cursor-pointer group rounded-2xl"
              >
                <img
                  src={getOptimizedImageUrl(gallery[2], 800)}
                  alt={`${trip.title} Preview 2`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                <div className="absolute inset-0 bg-black/15 group-hover:bg-transparent transition-colors" />

                {/* View All Photos Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openLightbox(0);
                  }}
                  className="absolute bottom-3.5 right-3.5 z-10 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-stone-900/90 hover:bg-black text-white text-xs font-semibold backdrop-blur-md transition-all border border-white/20 shadow-lg active:scale-95 cursor-pointer"
                >
                  <Images className="w-3.5 h-3.5 text-[#ea580c]" />
                  <span>{gallery.length > 3 ? `+${gallery.length - 3} more • All ${gallery.length} photos` : `All ${gallery.length} photos`}</span>
                </button>
              </div>
            </div>
          </div>
        ) : gallery.length === 2 ? (
          <div className="hidden md:grid grid-cols-2 gap-3.5 h-[480px] rounded-3xl overflow-hidden mt-6 relative shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-stone-200/80 bg-stone-100">
            {gallery.slice(0, 2).map((img, i) => (
              <div key={i} onClick={() => openLightbox(i)} className="relative h-full overflow-hidden cursor-pointer group">
                <img src={getOptimizedImageUrl(img, 1200)} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                {i === 1 && (
                  <button type="button" onClick={(e) => { e.stopPropagation(); openLightbox(0); }} className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-stone-900/90 hover:bg-black text-white text-xs font-semibold backdrop-blur-md transition-all border border-white/20 shadow-lg cursor-pointer">
                    <Images className="w-3.5 h-3.5 text-[#ea580c]" />
                    <span>View both photos</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div
            onClick={() => openLightbox(0)}
            className="hidden md:block h-[480px] lg:h-[520px] rounded-3xl overflow-hidden mt-6 relative shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-stone-200/80 cursor-pointer group"
          >
            <img
              src={getOptimizedImageUrl(gallery[0] || trip.image, 1600)}
              alt={trip.title}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
            />
            <div className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-stone-900/85 text-white text-xs font-semibold backdrop-blur-md border border-white/20 shadow-lg">
              <Maximize2 className="w-3.5 h-3.5 text-[#ea580c]" />
              <span>Click to view full photo</span>
            </div>
          </div>
        )}

        {/* Mobile Viewport Carousel */}
        <div
          className="md:hidden relative h-[360px] rounded-3xl overflow-hidden mt-5 shadow-md border border-stone-200/80 bg-stone-950 cursor-pointer"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onClick={() => openLightbox(activeImageIndex)}
        >
          <div
            className="flex h-full w-full transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${activeImageIndex * 100}%)` }}
          >
            {gallery.map((imgSrc, index) => (
              <div key={index} className="relative h-full w-full shrink-0">
                <img
                  src={getOptimizedImageUrl(imgSrc, 1000)}
                  alt={`${trip.title} ${index + 1}`}
                  loading={index === 0 ? "eager" : "lazy"}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>

          {gallery.length > 1 && (
            <>
              <div className="absolute bottom-4 left-4 z-10 bg-black/70 backdrop-blur-md text-white text-[10.5px] font-semibold px-3 py-1 rounded-full border border-white/10 flex items-center gap-1.5 select-none pointer-events-none">
                <Images className="w-3 h-3 text-[#ea580c]" />
                <span>{activeImageIndex + 1} / {gallery.length} Photos</span>
              </div>

              <div className="absolute bottom-4 right-4 z-10 flex gap-1.5 bg-black/60 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-white/10">
                {gallery.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveImageIndex(index);
                    }}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      activeImageIndex === index ? "w-4 bg-[#ea580c]" : "w-1.5 bg-white/50"
                    }`}
                    aria-label={`Go to slide ${index + 1}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Interactive Desktop Thumbnail Rail */}
        {gallery.length > 1 && (
          <div className="hidden md:flex items-center gap-2.5 mt-3.5 overflow-x-auto pb-1 no-scrollbar">
            {gallery.map((imgSrc, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => openLightbox(idx)}
                className="relative size-16 lg:size-20 rounded-2xl overflow-hidden shrink-0 border-2 border-stone-200 hover:border-[#ea580c] transition-all group shadow-2xs cursor-pointer"
                title={`View photo ${idx + 1}`}
              >
                <img
                  src={getOptimizedImageUrl(imgSrc, 240)}
                  alt={`Thumbnail ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
              </button>
            ))}
            <button
              type="button"
              onClick={() => openLightbox(0)}
              className="h-16 lg:h-20 px-4 rounded-2xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-semibold shrink-0 flex items-center gap-2 transition-colors shadow-2xs cursor-pointer"
            >
              <Images className="w-4 h-4 text-[#ea580c]" />
              <span>View All ({gallery.length})</span>
            </button>
          </div>
        )}
      </header>

      <section className="px-6 md:px-10 py-10">
        <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-12">
          <div className="md:col-span-2">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
              {[
                { 
                  icon: Calendar, 
                  label: locale === "te" ? "ప్రారంభ తేదీ / బ్యాచ్‌లు" : locale === "hi" ? "ప్రారoభ తిథి / బ్యాచ్" : "Dates / Batches", 
                  value: batches.length > 0
                    ? batches.map((b: any) => b.label || formatDate(b.startDate)).join(", ")
                    : (trip.destination?.toLowerCase().includes("sabarimala") 
                      ? (locale === "te" ? "ప్రతి నెల" : locale === "hi" ? "హర మహీనే" : "Every Month") 
                      : formatDate(trip.date))
                },
                { icon: Clock, label: locale === "te" ? "వ్యవధి" : locale === "hi" ? "అవధి" : "Duration", value: trip.duration || "—" },
                { icon: MapPin, label: locale === "te" ? "ప్రాంతం" : locale === "hi" ? "క్షేత్ర" : "Region", value: trip.destination },
              ].map((s: any) => (
                <div key={s.label} className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-2xs hover:shadow-xs transition-shadow">
                  <s.icon className="w-4 h-4 text-[#ea580c] mb-2" />
                  <div className="text-[10px] uppercase tracking-widest font-bold text-stone-400">{s.label}</div>
                  <div className="font-sans text-base md:text-lg font-bold mt-1 text-stone-900 truncate" title={s.value}>{s.value}</div>
                </div>
              ))}
            </div>

            {/* Upcoming Batches & Available Dates Section */}
            {batches.length > 0 ? (
              <div className="mb-10 rounded-2xl border border-[#ea580c]/30 bg-orange-50/40 p-5 md:p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-orange-200/60 pb-3 mb-4">
                  <div>
                    <h3 className="font-display text-xl font-medium text-stone-900 flex items-center gap-2">
                      <span>📅</span> {locale === "te" ? "రాబోయే వీకెండ్ బ్యాచ్‌లు & తేదీలు" : locale === "hi" ? "आगामी सप्ताहांत बैच और तिथियां" : "Upcoming Weekend Batches & Departure Dates"}
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5 font-body">
                      {locale === "te" ? "మీకు నచ్చిన బ్యాచ్ తేదీని ఎంచుకోండి." : locale === "hi" ? "अपनी पसंदीदा प्रस्थान तिथि चुनें।" : "Select your preferred batch departure date below to reserve your slot."}
                    </p>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-[#ea580c] px-3.5 py-1 text-xs font-bold text-white shadow-sm self-start sm:self-auto">
                    {batches.length} {batches.length === 1 ? "Batch Available" : "Batches Available"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {batches.map((b: any, index: number) => {
                    const isSelected = selectedBatch === b;
                    const batchLabel = b.label || `Batch ${index + 1}`;
                    const startDateStr = formatDate(b.startDate);
                    const endDateStr = formatDate(b.endDate);
                    const seatsText = b.seats ? `${b.seats} Seats Available` : "Seats Available";

                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() => setSelectedBatch(b)}
                        className={`text-left p-4 rounded-xl border transition-all duration-300 relative ${
                          isSelected
                            ? "border-[#ea580c] bg-white shadow-md ring-2 ring-[#ea580c]/30"
                            : "border-stone-200 bg-white hover:border-stone-300 hover:shadow-sm"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-bold uppercase tracking-wider ${isSelected ? "text-[#ea580c]" : "text-stone-700"}`}>
                            {batchLabel}
                          </span>
                          {isSelected && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#ea580c] text-white px-2 py-0.5 rounded-full">
                              Selected ✓
                            </span>
                          )}
                        </div>
                        <div className="font-display text-base font-semibold text-stone-900 mt-1.5">
                          {startDateStr} {b.endDate ? `to ${endDateStr}` : ""}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-stone-500 mt-2.5 pt-2 border-t border-stone-100 font-body">
                          <span className="font-extrabold text-[#ea580c] text-xs">
                            {b.price ? (
                              (() => {
                                const num = parseFloat(b.price.toString().replace(/[^0-9.]/g, ""));
                                return !isNaN(num) ? `₹${num.toLocaleString("en-IN")}` : (b.price.toString().startsWith("₹") ? b.price : `₹${b.price}`);
                              })()
                            ) : (
                              trip.price ? (
                                (() => {
                                  const num = parseFloat(trip.price.toString().replace(/[^0-9.]/g, ""));
                                  return !isNaN(num) ? `₹${num.toLocaleString("en-IN")}` : (trip.price.toString().startsWith("₹") ? trip.price : `₹${trip.price}`);
                                })()
                              ) : "₹1"
                            )}
                          </span>
                          <span className="font-semibold text-stone-700">{seatsText}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (trip.startDate || trip.date) && (
              <div className="mb-8 rounded-xl border border-stone-200 bg-stone-50 p-4 flex items-center justify-between text-xs text-stone-700 font-body">
                <span className="font-semibold">Departure Date:</span>
                <span>{formatDate(trip.startDate || trip.date)} {trip.endDate ? `to ${formatDate(trip.endDate)}` : ""}</span>
              </div>
            )}

            <div className="prose prose-stone max-w-none">
              <h3 className="font-sans text-2xl font-extrabold tracking-tight mb-4 text-stone-900">
                {locale === "te" ? "ఈ ప్రయాణం గురించి" : locale === "hi" ? "इस यात्रा के बारे में" : "About this trip"}
              </h3>
              <p className="text-stone-700 text-sm sm:text-base leading-relaxed whitespace-pre-line font-sans font-normal">
                {trip.description}
              </p>
            </div>

            {trip.highlights && trip.highlights.length > 0 && (
              <div className="mt-12">
                <h3 className="font-sans text-2xl font-extrabold tracking-tight mb-4 text-stone-900">
                  {locale === "te" ? "ముఖ్యాంశాలు" : locale === "hi" ? "मुख्य विशेषताएं" : "Highlights"}
                </h3>
                <ul className="grid md:grid-cols-2 gap-3">
                  {trip.highlights.map((h: string, i: number) => (
                    <li key={i} className="bg-white rounded-2xl px-5 py-3.5 text-sm font-sans font-medium text-stone-700 border border-stone-200/90 shadow-2xs flex items-center gap-2.5">
                      <span className="w-2 h-2 rounded-full bg-[#ea580c] shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Detailed Day-by-Day Itinerary */}
            {trip.itinerary && trip.itinerary.length > 0 && (
              <div className="mt-14 space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-7 rounded-full bg-[#ea580c]" />
                  <h3 className="font-sans text-2xl sm:text-3xl font-black tracking-tight text-stone-900">
                    {locale === "te" ? "వివరణాత్మక ప్రయాణ ప్రణాళిక" : locale === "hi" ? "विस्तृत यात्रा कार्यक्रम" : "Detailed Day-by-Day Itinerary"}
                  </h3>
                </div>

                <div className="space-y-6">
                  {trip.itinerary.map((item: any, i: number) => {
                    const parsedLines = parseItineraryDetails(item.description);
                    
                    return (
                      <div 
                        key={i} 
                        className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-[0_2px_16px_rgba(0,0,0,0.03)] hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 group"
                      >
                        {/* Day Header - Highly Prominent & Prestigious */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-5 mb-6">
                          <div className="flex items-center gap-3.5">
                            <span className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2 text-xs font-black text-white uppercase tracking-wider shadow-sm shadow-orange-600/25 shrink-0 select-none">
                              {item.day || (locale === "te" ? `రోజు ${i + 1}` : locale === "hi" ? `दिन ${i + 1}` : `Day ${i + 1}`)}
                            </span>
                            <h4 className="font-sans text-xl sm:text-2xl font-black text-stone-900 group-hover:text-[#ea580c] transition-colors duration-200 tracking-tight">
                              {item.title}
                            </h4>
                          </div>
                        </div>

                        {/* Architectural Vertical Timeline Spine */}
                        <div className="relative pl-7 ml-3.5 border-l-2 border-stone-200/80 space-y-5">
                          {parsedLines.map((line: any, idx: number) => (
                            <div key={idx} className="relative group/step">
                              {/* Hollow luxury timeline node */}
                              <div className="absolute -left-[36px] top-1.5 size-4 rounded-full bg-white border-2 border-stone-300 group-hover/step:border-[#ea580c] transition-all duration-300 flex items-center justify-center shadow-2xs">
                                <div className="size-1.5 rounded-full bg-stone-400 group-hover/step:bg-[#ea580c] transition-colors duration-300" />
                              </div>

                              <div className="space-y-1.5">
                                {line.time && (
                                  <span className="inline-block shrink-0 bg-orange-50 border border-orange-200/90 rounded-md px-2.5 py-0.5 text-[11px] font-bold text-[#ea580c] font-mono tracking-wider w-fit select-none">
                                    {line.time}
                                  </span>
                                )}
                                <p className="text-[14.5px] sm:text-base text-stone-700 leading-relaxed font-sans font-normal">
                                  {line.content}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Inclusions */}
            {trip.inclusions && trip.inclusions.length > 0 && (
              <div className="mt-14">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-2 h-7 rounded-full bg-emerald-500" />
                  <h3 className="font-sans text-2xl sm:text-3xl font-black tracking-tight text-stone-900">
                    {locale === "te" ? "ఏమి చేర్చబడింది" : locale === "hi" ? "क्या शामिल है" : "What's Included"}
                  </h3>
                </div>
                <ul className="grid sm:grid-cols-2 gap-3.5">
                  {trip.inclusions.map((inc: string, i: number) => (
                    <li key={i} className="bg-white rounded-2xl p-4 border border-stone-200/90 shadow-2xs flex items-start gap-3 text-sm text-stone-800 font-sans font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Completed Trip Photos & Verified Reviews Showcase */}
            {isCompletedTrip && completedShowcase && (
              <div className="mt-14 space-y-12">
                {/* 1. Completed Trip Photos & Memories */}
                {(completedShowcase.completedPhotos.length > 0 || completedShowcase.recap) && (
                  <div className="rounded-3xl bg-stone-50/80 border border-stone-200/90 p-6 sm:p-8 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[10px] font-bold uppercase tracking-widest mb-2">
                          <Images className="w-3 h-3" />
                          Completed Batch Moments
                        </span>
                        <h3 className="font-sans text-2xl sm:text-3xl font-black tracking-tight text-stone-900">
                          Trip Photos &amp; Memories
                        </h3>
                      </div>
                      {trip.slug && (
                        <Link
                          href={`/trip-memories/${trip.slug}`}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ea580c] hover:underline self-start sm:self-center"
                        >
                          <span>Open Full Scrapbook</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>

                    {completedShowcase.recap && (
                      <p className="text-sm text-stone-700 leading-relaxed bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/70 italic">
                        &ldquo;{completedShowcase.recap}&rdquo;
                      </p>
                    )}

                    {completedShowcase.completedPhotos.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                        {completedShowcase.completedPhotos.slice(0, 9).map((photo, idx) => {
                          const galleryIdx = gallery.indexOf(photo.url);
                          return (
                            <button
                              key={photo.url + idx}
                              type="button"
                              onClick={() => openLightbox(galleryIdx >= 0 ? galleryIdx : 0)}
                              className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-stone-200 border border-stone-200/80 shadow-xs text-left"
                            >
                              <img
                                src={getOptimizedImageUrl(photo.url, 600)}
                                alt={photo.caption || `${trip.destination} photo ${idx + 1}`}
                                loading="lazy"
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
                                <span className="text-[11px] font-semibold text-white truncate">
                                  {photo.author ? `By ${photo.author}` : "View Full Photo"}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Verified Traveler Reviews */}
                {completedShowcase.reviews.length > 0 && (
                  <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-[10px] font-bold uppercase tracking-widest mb-2">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          {completedShowcase.isCommunityFallback ? "Community Reviews" : "Verified Trip Reviews"}
                        </span>
                        <h3 className="font-sans text-2xl sm:text-3xl font-black tracking-tight text-stone-900">
                          What Travelers Said
                        </h3>
                      </div>

                      <div className="flex items-center gap-2 bg-stone-50 border border-stone-200/90 rounded-full px-4 py-2 self-start sm:self-end">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                        <span className="font-bold text-sm text-stone-900">{completedShowcase.averageRating}</span>
                        <span className="text-xs text-stone-500">
                          ({completedShowcase.totalReviews} {completedShowcase.totalReviews === 1 ? "review" : "reviews"})
                        </span>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      {completedShowcase.reviews.slice(0, 6).map((rev: any, idx: number) => (
                        <div
                          key={rev._id || idx}
                          className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-2xs flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-0.5">
                                {Array.from({ length: 5 }).map((_, sIdx) => (
                                  <Star
                                    key={sIdx}
                                    className={`w-3.5 h-3.5 ${
                                      sIdx < (rev.rating || 5)
                                        ? "fill-amber-400 text-amber-400"
                                        : "text-stone-200"
                                    }`}
                                  />
                                ))}
                              </div>
                              {rev.verified && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full">
                                  <CheckCircle2 className="w-2.5 h-2.5" />
                                  Verified
                                </span>
                              )}
                            </div>

                            <p className="text-sm text-stone-700 leading-relaxed">
                              &ldquo;{rev.quote}&rdquo;
                            </p>

                            {rev.photos && rev.photos.length > 0 && (
                              <div className="flex gap-2 pt-1">
                                {rev.photos.slice(0, 3).map((pUrl: string, pIdx: number) => {
                                  const gIdx = gallery.indexOf(pUrl);
                                  return (
                                    <button
                                      key={pUrl + pIdx}
                                      type="button"
                                      onClick={() => openLightbox(gIdx >= 0 ? gIdx : 0)}
                                      className="w-14 h-14 rounded-xl overflow-hidden border border-stone-200 shrink-0"
                                    >
                                      <img
                                        src={getOptimizedImageUrl(pUrl, 200)}
                                        alt="Traveler review photo"
                                        className="w-full h-full object-cover"
                                      />
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-between pt-3 border-t border-stone-100 text-xs">
                            <span className="font-bold text-stone-900">{rev.name}</span>
                            {rev.location && <span className="text-stone-400">{rev.location}</span>}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="text-right">
                      <Link
                        href="/reviews"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ea580c] hover:underline"
                      >
                        <span>Read all traveler reviews</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Travel & Transportation Policy Notice */}
            <div className="mt-12 p-6 md:p-8 rounded-3xl bg-amber-50/70 border border-amber-200/90 text-stone-900 font-sans">
              <h4 className="font-sans text-base sm:text-lg font-bold text-amber-900 flex items-center gap-2.5 mb-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>{locale === "te" ? "ముఖ్యమైన ప్రయాణ విధానం" : locale === "hi" ? "महत्वपूर्ण यात्रा नीति" : "Important Travel Policy"}</span>
              </h4>
              <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                {locale === "te" ? (
                  <>దయచేసి గమనించండి <strong>ప్రయాణ ఖర్చులో రైలు టిక్కెట్లు మరియు విమాన టిక్కెట్లు చేర్చబడవు</strong>. ప్రయాణీకులందరూ తమంతట తాముగా ప్రారంభ నగరంలో కేటాయించిన సమావేశ స్థానానికి చేరుకోవాలి. ట్రిప్ ప్రారంభానికి ముందే అఖిల్ ఖచ్చితమైన ప్రారంభ ప్రదేశం మరియు సమావేశ వివరాలను తెలియజేస్తారు.</>
                ) : locale === "hi" ? (
                  <>कृपया ध्यान दें कि <strong>यात्रा लागत में ट्रेन टिकट और उड़ान टिकट शामिल नहीं हैं</strong>। सभी यात्रियों को अपने दम पर शुरुआती शहर में निर्धारित बैठक बिंदु तक पहुंचना होगा। अखिल यात्रा प्रस्थान से पहले सटीक प्रारंभिक स्थान और बैठक के विवरण साझा करेंगे।</>
                ) : (
                  <>Please note that <strong>train tickets and flight tickets are not included</strong> in the trip cost. All travellers must reach the designated meeting point in the starting city by themselves. Akhil will communicate the exact starting location and meeting coordinates prior to the trip departure.</>
                )}
              </p>
            </div>
          </div>
          <div>
            <form onSubmit={submit} data-testid="trip-join-form" className="bg-white rounded-3xl p-6 md:p-8 border border-stone-200/90 shadow-xl sticky top-28 space-y-4">
              <div className="flex flex-col gap-4 border-b border-stone-100 pb-4">
                {isCompletedTrip && (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200/80 p-3.5 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-emerald-900 leading-relaxed">
                      <strong className="block font-bold">Batch Successfully Completed</strong>
                      Online booking is closed for this past date. Request the next upcoming batch below and we&apos;ll notify you first!
                    </div>
                  </div>
                )}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-[#ea580c] font-black">
                      {isCompletedTrip
                        ? (locale === "te" ? "తదుపరి బ్యాచ్ కోసం అభ్యర్థించండి" : locale === "hi" ? "अगले बैच के लिए अनुरोध करें" : "Request Next Batch")
                        : (locale === "te" ? "ఈ ట్రిప్ కోసం విచారించండి" : locale === "hi" ? "इस यात्रा के लिए पूछताछ करें" : "Inquire for this Trip")}
                    </div>
                    <div className="font-sans text-3xl font-black text-stone-900 mt-1 tracking-tight">
                      {(() => {
                        const rawP = selectedBatch?.price || trip.price;
                        if (!rawP) return locale === "te" ? "ధర కోసం సంప్రదించండి" : locale === "hi" ? "कीमत के लिए संपर्क करें" : "Contact for Price";
                        const num = parseFloat(rawP.toString().replace(/[^0-9.]/g, ""));
                        return !isNaN(num) ? `₹${num.toLocaleString("en-IN")}` : (rawP.toString().startsWith("₹") ? rawP : `₹${rawP}`);
                      })()}
                    </div>
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => generateBrochurePdf(trip, locale)}
                    title="Download Brochure PDF"
                    className="inline-flex items-center gap-1.5 bg-[#ea580c]/10 hover:bg-[#ea580c]/15 text-[#ea580c] border border-[#ea580c]/20 hover:border-[#ea580c]/30 text-[10px] font-bold uppercase tracking-wider rounded-lg px-3 py-2 transition-all duration-300 shrink-0"
                  >
                    <Download size={12} className="animate-pulse" /> Brochure
                  </button>
                </div>
              </div>

              {selectedBatch && (
                <div className="rounded-xl bg-orange-50 p-3 border border-[#ea580c]/30 flex items-center justify-between">
                  <div>
                    <span className="text-[9px] uppercase tracking-widest text-[#ea580c] font-bold block">Selected Departure Batch</span>
                    <span className="text-xs font-semibold text-stone-900 font-display">
                      {selectedBatch.label || `${formatDate(selectedBatch.startDate)} to ${formatDate(selectedBatch.endDate)}`}
                    </span>
                  </div>
                  <span className="text-[9px] font-bold bg-[#ea580c] text-white px-2 py-0.5 rounded-full">
                    Selected
                  </span>
                </div>
              )}

              {/* Full Name */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                  {t("full_name")}
                </label>
                <Input
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder={locale === "te" ? "మీ పూర్తి పేరు నమోదు చేయండి" : locale === "hi" ? "अपना पूरा नाम दर्ज करें" : "Enter your full name"}
                  data-testid="join-name"
                  className="glass border-stone-200 bg-white/90 text-stone-900 placeholder:text-stone-400 focus-visible:ring-soloz-primary focus:border-[#ea580c]"
                />
              </div>

              {/* Age & Blood Group */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                    {locale === "te" ? "వయస్సు" : locale === "hi" ? "उम्र" : "Age"}
                  </label>
                  <Input
                    required
                    type="number"
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    placeholder={locale === "te" ? "వయస్సు" : locale === "hi" ? "उम्र" : "Age"}
                    className="glass border-stone-200 bg-white/90 text-stone-900 placeholder:text-stone-400 focus-visible:ring-soloz-primary focus:border-[#ea580c]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                    {locale === "te" ? "రక్త గ్రూపు" : locale === "hi" ? "रक्त समूह" : "Blood Group"}
                  </label>
                  <div className="relative">
                    <select
                      required
                      value={form.bloodGroup}
                      onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                      className="w-full glass border border-stone-200 bg-white/90 h-10 text-stone-900 text-sm px-3 pr-10 rounded-md focus:outline-none focus:ring-1 focus:ring-[#ea580c]/20 focus:border-[#ea580c] appearance-none cursor-pointer"
                    >
                      <option value="" disabled className="text-stone-400">{locale === "te" ? "రక్తం" : locale === "hi" ? "रक्त" : "Blood"}</option>
                      {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-stone-400">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"></path>
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Number */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                  {locale === "te" ? "మొబైల్ నంబర్" : locale === "hi" ? "मोबाइल नंबर" : "Mobile Number"}
                </label>
                <Input
                  required
                  type="tel"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  placeholder={locale === "te" ? "10 అంకెల మొబైల్ నంబర్" : locale === "hi" ? "10-अंकीय मोबाइल नंबर" : "Enter 10-digit mobile number"}
                  data-testid="join-mobile"
                  className="glass border-stone-200 bg-white/90 text-stone-900 placeholder:text-stone-400 focus-visible:ring-soloz-primary focus:border-[#ea580c]"
                />
              </div>

              {/* Email Address */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                  {t("email_address")}
                </label>
                <Input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="yourname@example.com"
                  data-testid="join-email"
                  className="glass border-stone-200 bg-white/90 text-stone-900 placeholder:text-stone-400 focus-visible:ring-soloz-primary focus:border-[#ea580c]"
                />
              </div>

              {/* Number of Travelers Select Dropdown */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                  {locale === "te" ? "ప్రయాణీకుల సంఖ్య" : locale === "hi" ? "यात्रियों की संख्या" : "Number of Travellers"}
                </label>
                <div className="relative">
                  <select
                    required
                    value={form.travelers}
                    onChange={(e) => setForm({ ...form, travelers: parseInt(e.target.value) || 1 })}
                    data-testid="join-travelers"
                    className="w-full glass border border-stone-200 bg-white/90 h-10 text-stone-900 text-sm px-3 pr-10 rounded-md focus:outline-none focus:ring-1 focus:ring-[#ea580c]/20 focus:border-[#ea580c] appearance-none cursor-pointer"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
                      <option key={num} value={num}>
                        {num} {num === 1 ? (locale === "te" ? "ప్రయాణీకుడు" : locale === "hi" ? "यात्री" : "Traveller") : (locale === "te" ? "ప్రయాణీకులు" : locale === "hi" ? "यात्री" : "Travellers")}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-stone-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"></path>
                    </svg>
                  </div>
                </div>
              </div>

              {/* Message for Akhil */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                  {locale === "te" ? "అఖిల్‌కు సందేశం (ఐచ్ఛికం)" : locale === "hi" ? "अखिल के लिए संदेश (वैकल्पिक)" : "Message for Akhil (Optional)"}
                </label>
                <Textarea
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder={locale === "te" ? "ఏవైనా ప్రశ్నలు లేదా ప్రయాణ ప్రాధాన్యతలు?" : locale === "hi" ? "कोई प्रश्न या यात्रा प्राथमिकताएं?" : "Any questions or travel preferences?"}
                  data-testid="join-message"
                  className="glass border-stone-200 bg-white/90 text-stone-900 placeholder:text-stone-400 focus-visible:ring-soloz-primary focus:border-[#ea580c] min-h-[80px]"
                />
              </div>

              {/* Styled Travel Policy Notice Card */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-900 leading-normal font-body">
                <strong>{locale === "te" ? "⚠️ బుకింగ్ నోటీసు:" : locale === "hi" ? "⚠️ बुकिंग सूचना:" : "⚠️ Booking Notice:"}</strong> {locale === "te" ? "ప్రారంభ నగరానికి రైలు/విమాన టిక్కెట్లు చేర్చబడవు. మీరు నేరుగా అసెంబ్లీ పాయింట్ వద్ద అఖిల్‌ను కలుస్తారు." : locale === "hi" ? "शुरुआती शहर के लिए ट्रेन/उड़ान टिकट शामिल नहीं हैं। आप सीधे असेंबली पॉइंट पर अखिल से मिलेंगे।" : "Train/flight tickets to the starting city are not included. You will meet Akhil directly at the assembly point."}
              </div>

              <div className="space-y-2.5 pt-2">
                {isCompletedTrip ? (
                  <>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={(e) => submit(e, "whatsapp")}
                      data-testid="join-submit-whatsapp"
                      className="w-full gradient-orange text-white hover:opacity-95 rounded-full h-12 font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {locale === "te" ? "తదుపరి బ్యాచ్ కోసం వాట్సాప్ చేయండి" : locale === "hi" ? "अगले बैच के लिए व्हाट्सएप करें" : "Request Next Batch via WhatsApp"}
                    </button>
                    <Link
                      href="/upcoming-trips"
                      className="w-full py-2.5 px-4 rounded-full border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 font-semibold text-xs flex items-center justify-center gap-2 transition-all"
                    >
                      <span>{locale === "te" ? "రాబోయే ట్రిప్స్ చూడండి" : locale === "hi" ? "आगामी यात्राएं देखें" : "Explore Open Upcoming Trips"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </>
                ) : (
                  <>
                    <Button
                      type="button"
                      disabled={submitting}
                      onClick={(e) => submit(e, "payu")}
                      data-testid="join-submit-payu"
                      className="w-full gradient-orange text-white hover:opacity-95 rounded-full h-12 font-medium flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all"
                    >
                      {submitting && bookingAction === "payu" ? (
                        <span className="flex items-center gap-2">
                          <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Initiating PayU Checkout...
                        </span>
                      ) : (
                        <>
                          <CreditCard className="w-4 h-4" />
                          {locale === "te" ? "ఆన్‌లైన్ చెల్లించి సీటు పొందండి (PayU)" : locale === "hi" ? "ऑनलाइन भुगतान करें और सीट बुक करें (PayU)" : "Book & Pay Online (PayU)"}
                        </>
                      )}
                    </Button>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={(e) => submit(e, "whatsapp")}
                      data-testid="join-submit-whatsapp"
                      className="w-full py-2.5 px-4 rounded-full border border-emerald-500/40 bg-emerald-50/60 text-emerald-800 hover:bg-emerald-100 font-semibold text-xs flex items-center justify-center gap-2 transition-all"
                    >
                      <MessageCircle className="w-4 h-4 text-emerald-600" />
                      {locale === "te" ? "వాట్సాప్ ద్వారా విచారించండి" : locale === "hi" ? "व्हाट्सएप द्वारा पूछताछ करें" : "Inquire / Reserve via WhatsApp"}
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* High-Resolution Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div 
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-200"
          onClick={() => setLightboxOpen(false)}
        >
          {/* Lightbox Top Bar */}
          <div 
            className="flex items-center justify-between text-white z-10 w-full max-w-7xl mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-white/10 border border-white/15">
                {lightboxIndex + 1} / {gallery.length}
              </span>
              <span className="text-sm font-medium text-stone-300 hidden sm:inline truncate max-w-md font-sans">
                {trip.title || trip.destination}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="size-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all border border-white/10 active:scale-95 cursor-pointer"
              aria-label="Close Lightbox"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Active Photo Container with Navigation Arrows */}
          <div 
            className="relative flex-1 flex items-center justify-center my-4 overflow-hidden select-none"
            onClick={(e) => e.stopPropagation()}
          >
            {gallery.length > 1 && (
              <button
                type="button"
                onClick={() => setLightboxIndex((prev) => (prev - 1 + gallery.length) % gallery.length)}
                className="absolute left-2 sm:left-6 z-20 size-11 sm:size-12 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition-all border border-white/20 backdrop-blur-md active:scale-90 cursor-pointer shadow-xl"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <img
              src={getOptimizedImageUrl(gallery[lightboxIndex], 2000)}
              alt={`${trip.title} Fullscreen ${lightboxIndex + 1}`}
              className="max-h-[75vh] max-w-[90vw] object-contain rounded-2xl shadow-2xl transition-all duration-300"
            />

            {gallery.length > 1 && (
              <button
                type="button"
                onClick={() => setLightboxIndex((prev) => (prev + 1) % gallery.length)}
                className="absolute right-2 sm:right-6 z-20 size-11 sm:size-12 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition-all border border-white/20 backdrop-blur-md active:scale-90 cursor-pointer shadow-xl"
                aria-label="Next image"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* Lightbox Bottom Interactive Thumbnail Strip */}
          {gallery.length > 1 && (
            <div 
              className="flex items-center justify-center gap-2 overflow-x-auto py-2 z-10 no-scrollbar max-w-2xl mx-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {gallery.map((imgSrc, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className={`relative size-12 sm:size-14 rounded-xl overflow-hidden shrink-0 transition-all cursor-pointer ${
                    lightboxIndex === idx ? "ring-2 ring-[#ea580c] scale-105" : "opacity-40 hover:opacity-100"
                  }`}
                  aria-label={`Jump to image ${idx + 1}`}
                >
                  <img src={getOptimizedImageUrl(imgSrc, 200)} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <TermsModal
        isOpen={showTerms}
        onClose={() => setShowTerms(false)}
        onAccept={handleActualSubmit}
      />
      <SuccessModal
        isOpen={showSuccess}
        onClose={() => setShowSuccess(false)}
        title={locale === "te" ? "అభ్యర్థన విజయవంతంగా సమర్పించబడింది!" : locale === "hi" ? "अनुरोध सफलतापूर्वक प्रस्तुत किया गया!" : "Request Submitted Successfully!"}
        message={locale === "te" ? "ధన్యవాదాలు! మీ బుకింగ్‌ను ధృవీకరించడానికి అఖిల్ త్వరలోనే వాట్సాప్ లేదా ఈమెయిల్ ద్వారా మిమ్మల్ని సంప్రదిస్తారు." : locale === "hi" ? "धन्यवाद! आपकी बुकिंग की पुष्टि करने के लिए अखिल जल्द ही व्हाट्सएप या ईमेल के माध्यम से आपसे संपर्क करेंगे।" : "Thank you! Akhil will contact you shortly via WhatsApp or email to confirm your booking."}
        whatsappUrl={waUrl}
      />
    </div>
  );
}

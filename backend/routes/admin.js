const express = require("express");
const ImageKit = require("imagekit");
const imagekit = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT
});
const { connectDB } = require("../lib/db");
const { clearCache } = require("../lib/cache");
const { requireAuth } = require("../middleware/auth");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const https = require("https");

const Trip = require("../models/Trip");
const Destination = require("../models/Destination");
const Blog = require("../models/Blog");
const Gallery = require("../models/Gallery");
const Testimonial = require("../models/Testimonial");
const Contact = require("../models/Contact");
const SiteSetting = require("../models/SiteSetting");
const Career = require("../models/Career");
const Farmer = require("../models/Farmer");
const Reel = require("../models/Reel");
const MemoryPost = require("../models/MemoryPost");
const Booking = require("../models/Booking");
const EventRegistration = require("../models/EventRegistration");
const Event = require("../models/Event");

const { sendFarmerApprovalEmail, sendFarmerRejectionEmail, sendCareerReviewedEmail, sendCareerRejectionEmail, sendContactStatusEmail, sendContactApprovalEmail } = require("../lib/mailer");

const models = {
  trips: Trip,
  destinations: Destination,
  blogs: Blog,
  gallery: Gallery,
  testimonials: Testimonial,
  contacts: Contact,
  site_settings: SiteSetting,
  careers: Career,
  farmers: Farmer,
  reels: Reel,
  memories: MemoryPost,
  bookings: Booking,
  eventregistrations: EventRegistration,
  events: Event,
};

const router = express.Router();

// All admin routes require authentication
router.use(requireAuth);

// Auto-clear public read cache whenever admin mutates data
router.use((req, res, next) => {
  if (req.method !== "GET") {
    res.on("finish", () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        clearCache();
      }
    });
  }
  next();
});

// --- Upsert Site Setting by key (e.g., ayyapa_tours_config) ---
router.put("/settings/:key", async (req, res) => {
  try {
    await connectDB();
    const setting = await SiteSetting.findOneAndUpdate(
      { key: req.params.key },
      { key: req.params.key, value: req.body },
      { upsert: true, new: true }
    ).lean();
    res.json(setting.value);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- ImageKit upload signature ---
router.post("/upload/signature", (req, res) => {
  try {
    const authParams = imagekit.getAuthenticationParameters();
    res.json({
      ...authParams,
      publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
      urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT
    });
  } catch (error) {
    console.error("Upload signature error:", error);
    res.status(500).json({ error: "Failed to generate signature" });
  }
});

// --- Authenticated ImageKit Upload ---
router.post("/upload/file", async (req, res) => {
  try {
    const { file, fileName, folder } = req.body;
    if (!file || !fileName) {
      return res.status(400).json({ error: "Missing file or fileName in request body" });
    }
    const response = await imagekit.upload({
      file,
      fileName,
      folder: folder || "/wearesoloz"
    });
    res.json({ url: response.url });
  } catch (error) {
    console.error("Admin file upload error:", error);
    res.status(500).json({ error: error.message || "Failed to upload file to ImageKit" });
  }
});

// GET /api/admin/trips/:tripId/memories
router.get("/trips/:tripId/memories", async (req, res) => {
  try {
    await connectDB();
    const records = await MemoryPost.find({ tripId: req.params.tripId }).sort({ createdAt: -1 }).lean();
    res.json(records);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- AI Itinerary Extractor ---
function fetchImageAsBase64(url, maxRedirects = 5) {
  return new Promise((resolve, reject) => {
    if (maxRedirects <= 0) {
      return reject(new Error("Too many redirects fetching image"));
    }
    const httpLib = url.startsWith("http:") ? require("http") : https;
    httpLib.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const redirectUrl = new URL(res.headers.location, url).toString();
        return resolve(fetchImageAsBase64(redirectUrl, maxRedirects - 1));
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`Failed to get image, status code: ${res.statusCode}`));
      }
      const rawContentType = res.headers["content-type"] || "image/jpeg";
      const mimeType = rawContentType.split(";")[0].trim() || "image/jpeg";
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        const buffer = Buffer.concat(chunks);
        resolve({
          base64: buffer.toString("base64"),
          mimeType
        });
      });
    }).on("error", reject);
  });
}

function callGroqApi(apiKey, payload) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(payload);
    const req = https.request({
      hostname: 'api.groq.com',
      path: '/openai/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(postData)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode !== 200) {
          return reject(new Error(`Groq returned status ${res.statusCode}: ${data}`));
        }
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

router.post("/extract-itinerary", async (req, res) => {
  try {
    const { text, imageUrl } = req.body;
    if (!text && !imageUrl) {
      return res.status(400).json({ error: "Please provide either text or an imageUrl to extract itinerary details." });
    }

    const groqKey = process.env.GROQ_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;

    const prompt = `
You are an expert travel assistant. Analyze the provided image or text of a travel itinerary/trip poster and extract the trip details in the following JSON format. Do not return any other text, markdown formatting, or HTML wrappers. Return ONLY raw JSON.

JSON Schema:
{
  "destination": "Name of the destination/trip",
  "state": "State in India (or country if international)",
  "category": "One of: Temples, Treks, Adventure",
  "duration": "Duration description, e.g., '2 Days / 1 Night' or '6D / 5N'",
  "price": "Price value, e.g., '18,999' or 'Contact for Price'",
  "seats": 10,
  "description": "Detailed, engaging summary description of the trip highlights and overall experience.",
  "itinerary": [
    {
      "day": "Day 1",
      "title": "Title of the day's activity",
      "description": "EXTREMELY DETAILED day-by-day description. DO NOT SUMMARIZE. Extract all events, specific spots, timings, activities, transportation, sightseeing locations, and schedules for this day. Be as comprehensive as possible. Keep all information."
    }
  ],
  "inclusions": [
    "Inclusion item 1",
    "Inclusion item 2"
  ]
}
`;

    // 1. Fetch image if URL is provided
    let base64 = "";
    let mimeType = "image/jpeg";
    if (imageUrl) {
      try {
        const imgData = await fetchImageAsBase64(imageUrl);
        base64 = imgData.base64;
        mimeType = imgData.mimeType;
      } catch (imgErr) {
        console.error("Failed to fetch image base64:", imgErr.message);
      }
    }

    let parsedData = null;

    // Helper to safely extract JSON from AI response
    const extractJsonFromText = (rawText) => {
      if (!rawText) return null;
      let clean = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/g, "").trim();
      try {
        return JSON.parse(clean);
      } catch (e1) {
        const firstBrace = clean.indexOf("{");
        const lastBrace = clean.lastIndexOf("}");
        if (firstBrace !== -1 && lastBrace > firstBrace) {
          const jsonSub = clean.substring(firstBrace, lastBrace + 1);
          try {
            return JSON.parse(jsonSub);
          } catch (e2) {
            console.error("Failed to parse JSON substring:", e2.message);
          }
        }
      }
      return null;
    };

    const aiErrors = [];

    // 2. Try Groq AI FIRST (qwen/qwen3.8-27b supports native Vision for posters/flyers!)
    if (!parsedData && groqKey) {
      const groqModelsToTry = imageUrl
        ? [
            { name: "qwen/qwen3.8-27b", isVision: true }
          ]
        : [
            { name: "qwen/qwen3.8-27b", isVision: false },
            { name: "openai/gpt-oss-120b", isVision: false },
            { name: "openai/gpt-oss-20b", isVision: false }
          ];

      for (const mObj of groqModelsToTry) {
        try {
          const content = [{ type: "text", text: prompt }];
          if (mObj.isVision) {
            if (base64) {
              content.push({
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${base64}`
                }
              });
            } else if (imageUrl) {
              content.push({
                type: "image_url",
                image_url: {
                  url: imageUrl
                }
              });
            }
          }
          if (text) {
            content.push({
              type: "text",
              text: `Raw text reference:\n${text}`
            });
          }

          const payload = {
            model: mObj.name,
            messages: [{ role: "user", content }],
            temperature: 0.1
          };
          if (!mObj.isVision) {
            payload.response_format = { type: "json_object" };
          }

          const groqRes = await callGroqApi(groqKey, payload);
          if (groqRes && groqRes.choices && groqRes.choices[0] && groqRes.choices[0].message) {
            const choiceText = groqRes.choices[0].message.content;
            parsedData = extractJsonFromText(choiceText);
            if (parsedData && (parsedData.destination || parsedData.title)) {
              console.log(`✅ Groq AI (${mObj.name}) successfully extracted trip:`, parsedData.destination);
              break;
            }
          }
        } catch (groqErr) {
          console.error(`Groq AI (${mObj.name}) extraction failed:`, groqErr.message);
          aiErrors.push(`Groq ${mObj.name}: ${groqErr.message}`);
        }
      }
    }

    // 3. Fallback to Gemini Vision if imageUrl was provided and Groq failed
    if (imageUrl && !parsedData && geminiKey && base64) {
      const geminiVisionModels = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.5-pro"];
      for (const mName of geminiVisionModels) {
        try {
          const genAI = new GoogleGenerativeAI(geminiKey);
          const model = genAI.getGenerativeModel({ model: mName });

          const contentParts = [
            prompt,
            {
              inlineData: {
                data: base64,
                mimeType: mimeType
              }
            }
          ];
          if (text) {
            contentParts.push(`Additional text reference:\n${text}`);
          }

          const result = await model.generateContent(contentParts);
          const responseText = await result.response.text();
          parsedData = extractJsonFromText(responseText);
          if (parsedData && (parsedData.destination || parsedData.title)) {
            console.log(`✅ Gemini Vision (${mName}) successfully extracted trip:`, parsedData.destination);
            break;
          }
        } catch (geminiErr) {
          console.error(`Gemini Vision (${mName}) extraction failed:`, geminiErr.message);
          aiErrors.push(`Gemini ${mName}: ${geminiErr.message}`);
        }
      }
    }

    // 4. Fallback to Gemini Text if only text was provided and Groq failed
    if (!parsedData && !imageUrl && geminiKey) {
      const modelsToTry = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.5-pro"];
      for (const mName of modelsToTry) {
        try {
          const genAI = new GoogleGenerativeAI(geminiKey);
          const model = genAI.getGenerativeModel({ model: mName });
          const result = await model.generateContent([prompt, text]);
          const responseText = await result.response.text();
          parsedData = extractJsonFromText(responseText);
          if (parsedData && (parsedData.destination || parsedData.title)) {
            console.log(`✅ Gemini AI (${mName}) successfully extracted trip:`, parsedData.destination);
            break;
          }
        } catch (geminiErr) {
          console.error(`Gemini AI (${mName}) extraction failed:`, geminiErr.message);
          aiErrors.push(`Gemini ${mName}: ${geminiErr.message}`);
        }
      }
    }

    // 5. If image-only extraction failed across all Vision models, return an honest error instead of fake placeholder data
    if (!parsedData && imageUrl && !text) {
      return res.status(502).json({
        error: "Could not read details from this image via AI Vision. Please check server AI keys or paste the itinerary text.",
        details: aiErrors.slice(0, 3)
      });
    }

    // 6. Smart Regex Fallback Parser (only when raw text was provided)
    if (!parsedData) {
      const rawTextStr = `${text || ""} ${req.body.fileName || ""}`;
      const srcText = rawTextStr.toLowerCase();
      const lines = rawTextStr.split("\n").map(l => l.trim()).filter(Boolean);

      // Extract Destination
      let extractedDest = "";
      const titleLine = lines.find(l => l.includes("–") || l.includes("-") || l.toLowerCase().includes("expedition") || l.toLowerCase().includes("trip"));
      if (titleLine) {
        let clean = titleLine.replace(/[^\w\s\–\-]/gi, "").trim();
        if (clean.includes("–")) clean = clean.split("–").pop().trim();
        else if (clean.includes("-")) clean = clean.split("-").pop().trim();
        if (clean) extractedDest = clean;
      }
      if (!extractedDest) {
        if (srcText.includes("gandikota")) extractedDest = "Gandikota Camping Trip";
        else if (srcText.includes("gokarna")) extractedDest = "Gokarna Murudeshwar Honnavar";
        else if (srcText.includes("hampi")) extractedDest = "Hampi Heritage Expedition";
        else if (srcText.includes("ananthagiri")) extractedDest = "Ananthagiri Hills Adventure";
        else if (srcText.includes("wayanad")) extractedDest = "Wayanad Nature Expedition";
        else if (srcText.includes("chikmagalur")) extractedDest = "Chikmagalur Peak Trek";
        else if (srcText.includes("coorg")) extractedDest = "Coorg Coffee & Waterfalls";
        else if (srcText.includes("munnar")) extractedDest = "Munnar Tea Hills Expedition";
        else if (srcText.includes("goa")) extractedDest = "Goa & Dudhsagar Waterfalls";
        else extractedDest = "Group Trip Expedition";
      }

      // Extract Price
      let extractedPrice = "";
      const priceMatch = rawTextStr.match(/(?:price|cost|fee|amount|₹|rs\.?)\s*:?\s*₹?\s*([\d,]+)/i);
      if (priceMatch) {
        extractedPrice = priceMatch[1];
      }

      // Extract Duration
      let extractedDuration = "2 Days / 1 Night";
      const durationMatch = rawTextStr.match(/(\d+\s*Days?\s*\/\s*\d+\s*Nights?|\d+D\s*\/\s*\d+N)/i);
      if (durationMatch) {
        extractedDuration = durationMatch[1];
      }

      // Extract State
      let extractedState = "Karnataka";
      if (srcText.includes("gandikota") || srcText.includes("belum") || srcText.includes("yaganti") || srcText.includes("ahobilam") || srcText.includes("aruku") || srcText.includes("vanjangi")) {
        extractedState = "Andhra Pradesh";
      } else if (srcText.includes("wayanad") || srcText.includes("munnar") || srcText.includes("varkala") || srcText.includes("kerala")) {
        extractedState = "Kerala";
      } else if (srcText.includes("ananthagiri") || srcText.includes("vikarabad") || srcText.includes("telangana")) {
        extractedState = "Telangana";
      } else if (srcText.includes("goa") || srcText.includes("dudhsagar")) {
        extractedState = "Goa";
      }

      // Extract Category
      let extractedCategory = "Adventure";
      if (srcText.includes("temple") || srcText.includes("swamy") || srcText.includes("darshan") || srcText.includes("pilgrimage")) {
        extractedCategory = "Temples";
      } else if (srcText.includes("trek") || srcText.includes("peak") || srcText.includes("hills")) {
        extractedCategory = "Treks";
      }

      // Extract Inclusions & Exclusions
      const inclusions = [];
      const exclusions = [];
      let section = "";

      for (const l of lines) {
        if (l.toLowerCase().includes("include") && !l.toLowerCase().includes("exclude")) {
          section = "inclusions";
          continue;
        } else if (l.toLowerCase().includes("exclude")) {
          section = "exclusions";
          continue;
        }

        if (section === "inclusions" || section === "exclusions") {
          const cleanLine = l.replace(/^[\*\-\•\+\✅\❌\🚌\🏕️\🍽️\🏞️\🏰\🌅\🙏\🕳️\🛕\🔥\🎉\📸\👨\🩹\🚤\🎟️\☕\s]+/, "").trim();
          if (cleanLine.length > 3 && !cleanLine.toLowerCase().includes("limited seats") && !cleanLine.toLowerCase().includes("bookings") && !cleanLine.toLowerCase().includes("www.")) {
            if (section === "inclusions") inclusions.push(cleanLine);
            else exclusions.push(cleanLine);
          }
        }
      }

      parsedData = {
        destination: extractedDest,
        state: extractedState,
        category: extractedCategory,
        duration: extractedDuration,
        price: extractedPrice,
        seats: 10,
        description: `Join WeAreSoloZ for an unforgettable ${extractedDest} getaway! Explore scenic spots, waterfalls, temples, and coastal vibes with solo travelers.`,
        inclusions: [
          "Non-AC / AC Group Transportation",
          "Accommodation on Triple / Twin Sharing",
          "Guided Sightseeing & Trekking",
          "Trip Captain & First Aid Support"
        ],
        itinerary: [
          { day: "Day 1", title: "Assembly & Departure", description: "Overnight journey from Hyderabad / pickup location." },
          { day: "Day 2", title: "Sightseeing & Exploration", description: "Reach destination, check-in, explore main spots and temples." }
        ]
      };
    }

    res.json(parsedData);
  } catch (error) {
    console.error("AI Extractor error:", error);
    res.status(500).json({ error: error.message || "Failed to extract itinerary" });
  }
});

// --- GET Waiver Submissions for a Trip ---
router.get("/trips/:id/waivers", async (req, res) => {
  try {
    const WaiverSubmission = require("../models/WaiverSubmission");
    await connectDB();
    const waivers = await WaiverSubmission.find({ tripId: req.params.id }).sort({ createdAt: -1 }).lean();
    res.json(waivers);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- GET Feedback Submissions for a Trip ---
router.get("/trips/:id/feedbacks", async (req, res) => {
  try {
    const FeedbackSubmission = require("../models/FeedbackSubmission");
    await connectDB();
    const feedbacks = await FeedbackSubmission.find({ tripId: req.params.id }).sort({ createdAt: -1 }).lean();
    res.json(feedbacks);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- DELETE Waiver Submission ---
router.delete("/waivers/:submissionId", async (req, res) => {
  try {
    const WaiverSubmission = require("../models/WaiverSubmission");
    await connectDB();
    const result = await WaiverSubmission.findByIdAndDelete(req.params.submissionId);
    if (!result) {
      return res.status(404).json({ error: "Waiver submission not found" });
    }
    res.json({ success: true, message: "Waiver submission deleted successfully" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- RESEND Waiver Invoice Email ---
router.post("/waivers/:submissionId/resend-invoice", async (req, res) => {
  try {
    const WaiverSubmission = require("../models/WaiverSubmission");
    const Trip = require("../models/Trip");
    const { sendWaiverInvoiceEmail } = require("../lib/mailer");

    await connectDB();
    const waiver = await WaiverSubmission.findById(req.params.submissionId).lean();
    if (!waiver) {
      return res.status(404).json({ error: "Waiver submission not found" });
    }

    if (!waiver.email) {
      return res.status(400).json({ error: "Passenger has no email registered on file." });
    }

    const trip = await Trip.findById(waiver.tripId).lean();
    const sent = await sendWaiverInvoiceEmail(waiver, trip);

    if (!sent) {
      return res.status(500).json({ error: "Failed to send invoice email." });
    }

    res.json({ success: true, message: `Invoice email resent successfully to ${waiver.email}` });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- ISSUE SINGLE E-CERTIFICATE ---
router.post("/waivers/:submissionId/issue-certificate", async (req, res) => {
  try {
    const WaiverSubmission = require("../models/WaiverSubmission");
    const Trip = require("../models/Trip");
    const { sendCertificateIssuedEmail } = require("../lib/mailer");

    await connectDB();
    const waiver = await WaiverSubmission.findById(req.params.submissionId);
    if (!waiver) {
      return res.status(404).json({ error: "Waiver submission not found" });
    }

    if (!waiver.certificateId) {
      waiver.certificateId = `SLZ-CERT-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    }
    waiver.isCertificateIssued = true;
    waiver.certificateIssuedAt = new Date();
    await waiver.save();

    const trip = await Trip.findById(waiver.tripId).lean();
    const origin = req.headers.origin || "https://wearesoloz.com";
    const certUrl = `${origin}/certificate/${waiver.certificateId}`;

    let emailSent = false;
    if (waiver.email) {
      emailSent = await sendCertificateIssuedEmail(waiver, trip, certUrl);
    }

    res.json({
      success: true,
      message: `E-Certificate issued successfully for ${waiver.fullName}!`,
      certificateId: waiver.certificateId,
      certUrl,
      emailSent
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- TOGGLE / UPDATE E-CERTIFICATE STATUS (PATCH) ---
router.patch("/waivers/:submissionId/certificate", async (req, res) => {
  try {
    const WaiverSubmission = require("../models/WaiverSubmission");
    const Trip = require("../models/Trip");
    const { sendCertificateIssuedEmail } = require("../lib/mailer");

    await connectDB();
    const waiver = await WaiverSubmission.findById(req.params.submissionId);
    if (!waiver) {
      return res.status(404).json({ error: "Waiver submission not found" });
    }

    const shouldIssue = req.body && typeof req.body.isCertificateIssued === "boolean"
      ? req.body.isCertificateIssued
      : !waiver.isCertificateIssued;

    if (shouldIssue) {
      if (!waiver.certificateId) {
        waiver.certificateId = `SLZ-CERT-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
      }
      waiver.isCertificateIssued = true;
      waiver.certificateIssuedAt = new Date();
    } else {
      waiver.isCertificateIssued = false;
    }

    await waiver.save();

    if (shouldIssue && waiver.email) {
      const trip = await Trip.findById(waiver.tripId).lean();
      const origin = req.headers.origin || "https://wearesoloz.com";
      const certUrl = `${origin}/certificate/${waiver.certificateId}`;
      sendCertificateIssuedEmail(waiver, trip, certUrl).catch((err) => {
        console.error("Failed to send certificate email on issue:", err);
      });
    }

    res.json(waiver);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- SEND / RESEND E-CERTIFICATE EMAIL (POST) ---
router.post("/waivers/:submissionId/send-certificate", async (req, res) => {
  try {
    const WaiverSubmission = require("../models/WaiverSubmission");
    const Trip = require("../models/Trip");
    const { sendCertificateIssuedEmail } = require("../lib/mailer");

    await connectDB();
    const waiver = await WaiverSubmission.findById(req.params.submissionId);
    if (!waiver) {
      return res.status(404).json({ error: "Waiver submission not found" });
    }

    if (!waiver.email) {
      return res.status(400).json({ error: "Participant has no email address on file." });
    }

    if (!waiver.certificateId) {
      waiver.certificateId = `SLZ-CERT-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    }
    waiver.isCertificateIssued = true;
    if (!waiver.certificateIssuedAt) {
      waiver.certificateIssuedAt = new Date();
    }
    await waiver.save();

    const trip = await Trip.findById(waiver.tripId).lean();
    const origin = req.headers.origin || "https://wearesoloz.com";
    const certUrl = `${origin}/certificate/${waiver.certificateId}`;

    const sent = await sendCertificateIssuedEmail(waiver, trip, certUrl);
    if (!sent) {
      return res.status(502).json({ error: "Failed to send certificate email." });
    }

    res.json(waiver);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- ISSUE ALL E-CERTIFICATES FOR A TRIP ---
router.post("/trips/:tripId/issue-all-certificates", async (req, res) => {
  try {
    const WaiverSubmission = require("../models/WaiverSubmission");
    const Trip = require("../models/Trip");
    const { sendCertificateIssuedEmail } = require("../lib/mailer");

    await connectDB();
    const trip = await Trip.findById(req.params.tripId).lean();
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const waivers = await WaiverSubmission.find({ tripId: req.params.tripId });
    if (waivers.length === 0) {
      return res.status(400).json({ error: "No waiver submissions found for this trip." });
    }

    const origin = req.headers.origin || "https://wearesoloz.com";
    let count = 0;

    for (const waiver of waivers) {
      if (!waiver.certificateId) {
        waiver.certificateId = `SLZ-CERT-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
      }
      waiver.isCertificateIssued = true;
      waiver.certificateIssuedAt = new Date();
      await waiver.save();

      const certUrl = `${origin}/certificate/${waiver.certificateId}`;
      if (waiver.email) {
        sendCertificateIssuedEmail(waiver, trip, certUrl).catch(console.error);
      }
      count++;
    }

    res.json({
      success: true,
      message: `Successfully issued ${count} E-Certificates for ${trip.title || trip.destination}!`
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- DELETE Feedback Submission ---
router.delete("/feedbacks/:submissionId", async (req, res) => {
  try {
    const FeedbackSubmission = require("../models/FeedbackSubmission");
    await connectDB();
    const result = await FeedbackSubmission.findByIdAndDelete(req.params.submissionId);
    if (!result) {
      return res.status(404).json({ error: "Feedback submission not found" });
    }
    res.json({ success: true, message: "Feedback submission deleted successfully" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Generic CRUD ---

// GET /api/admin/:resource
router.get("/:resource", async (req, res) => {
  try {
    const Model = models[req.params.resource];
    if (!Model) return res.status(404).json({ error: "Unknown resource" });
    await connectDB();
    const records = await Model.find().sort({ createdAt: -1 }).lean();
    res.json(records);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Helper for flexible date parsing (e.g. DD-MM-YYYY "01-09-2026" -> Date object)
function parseFlexibleDate(dateStr) {
  if (!dateStr) return new Date();
  if (typeof dateStr === "object" && dateStr instanceof Date) return dateStr;
  
  if (typeof dateStr === "string" && /^\d{2}-\d{2}-\d{4}$/.test(dateStr.trim())) {
    const [day, month, year] = dateStr.trim().split("-");
    const d = new Date(`${year}-${month}-${day}`);
    if (!isNaN(d.getTime())) return d;
  }
  
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? new Date() : d;
}

// POST /api/admin/:resource
router.post("/:resource", async (req, res) => {
  try {
    const Model = models[req.params.resource];
    if (!Model) return res.status(404).json({ error: "Unknown resource" });
    await connectDB();

    if (req.params.resource === "trips") {
      req.body.date = parseFlexibleDate(req.body.startDate || req.body.date);
      req.body.startDate = parseFlexibleDate(req.body.startDate || req.body.date);
      req.body.endDate = parseFlexibleDate(req.body.endDate || req.body.startDate || req.body.date);

      if (!req.body.slug && req.body.destination) {
        req.body.slug = req.body.destination.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-");
      }

      if (req.body.slug) {
        let baseSlug = req.body.slug;
        let uniqueSlug = baseSlug;
        let counter = 1;
        while (await Model.findOne({ slug: uniqueSlug })) {
          uniqueSlug = `${baseSlug}-${counter}`;
          counter++;
        }
        req.body.slug = uniqueSlug;
      }

      if (!req.body.confirmationCode) {
        req.body.confirmationCode = req.body.slug;
      }
    }

    if (req.params.resource === "events") {
      if (!req.body.slug && req.body.title) {
        req.body.slug = req.body.title.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-");
      }
      if (req.body.slug) {
        let baseSlug = req.body.slug;
        let uniqueSlug = baseSlug;
        let counter = 1;
        while (await Model.findOne({ slug: uniqueSlug })) {
          uniqueSlug = `${baseSlug}-${counter}`;
          counter++;
        }
        req.body.slug = uniqueSlug;
      }
    }

    const record = await Model.create(req.body);
    res.status(201).json(record);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT & PATCH /api/admin/:resource/:id
const handleResourceUpdate = async (req, res) => {
  try {
    const Model = models[req.params.resource];
    if (!Model) return res.status(404).json({ error: "Unknown resource" });
    await connectDB();

    if (req.params.resource === "trips") {
      if (req.body.startDate || req.body.date) {
        req.body.date = parseFlexibleDate(req.body.startDate || req.body.date);
        req.body.startDate = parseFlexibleDate(req.body.startDate || req.body.date);
      }
      if (req.body.endDate) {
        req.body.endDate = parseFlexibleDate(req.body.endDate);
      }

      if (req.body.slug) {
        let baseSlug = req.body.slug;
        let uniqueSlug = baseSlug;
        let counter = 1;
        while (await Model.findOne({ _id: { $ne: req.params.id }, slug: uniqueSlug })) {
          uniqueSlug = `${baseSlug}-${counter}`;
          counter++;
        }
        req.body.slug = uniqueSlug;
      }
    }

    const prevRecord = await Model.findById(req.params.id).lean();
    if (!prevRecord) return res.status(404).json({ error: "Not found" });

    const record = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!record) return res.status(404).json({ error: "Not found" });

    // Send emails on status change to Approved/Reviewed/Contacted/Closed/Rejected
    if (req.params.resource === "farmers" && prevRecord.status !== "Approved" && record.status === "Approved") {
      sendFarmerApprovalEmail(record).catch(console.error);
    }
    if (req.params.resource === "farmers" && prevRecord.status !== "Rejected" && record.status === "Rejected") {
      sendFarmerRejectionEmail(record, req.body.rejectionReason || "Criteria mismatch / incomplete details").catch(console.error);
    }
    if (req.params.resource === "careers" && prevRecord.status !== "Reviewed" && record.status === "Reviewed") {
      sendCareerReviewedEmail(record).catch(console.error);
    }
    if (req.params.resource === "careers" && prevRecord.status !== "Rejected" && record.status === "Rejected") {
      sendCareerRejectionEmail(record, req.body.rejectionReason || "Profile criteria mismatch / incomplete details").catch(console.error);
    }
    if (req.params.resource === "contacts" && prevRecord.status !== record.status) {
      if (record.status === "contacted" || record.status === "closed") {
        sendContactStatusEmail(record, record.status).catch(console.error);
      } else if (record.status === "approved") {
        sendContactApprovalEmail(record).catch(console.error);
      }
    }

    if (req.params.resource === "trips" && record && record.destination) {
      const updateData = {};
      if (req.body.price !== undefined) updateData.price = record.price;
      if (req.body.batches !== undefined) updateData.batches = record.batches;
      if (req.body.confirmationLinkEnabled !== undefined) updateData.confirmationLinkEnabled = record.confirmationLinkEnabled;
      if (Object.keys(updateData).length > 0) {
        await Trip.updateMany({ destination: record.destination }, { $set: updateData }).catch(console.error);
      }
    }

    res.json(record);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

router.put("/:resource/:id", handleResourceUpdate);
router.patch("/:resource/:id", handleResourceUpdate);

// PayU Live Status Sync Endpoint for Admin Bookings Panel
router.post("/bookings/sync-payu", async (req, res) => {
  try {
    await connectDB();
    const { txnid, bookingId } = req.body || {};
    const key = process.env.PAYU_MERCHANT_KEY || "";
    const salt = process.env.PAYU_SALT || "";

    if (!key || !salt) {
      return res.status(500).json({ error: "PayU Merchant Key and Salt must be configured on server." });
    }

    let query = {};
    if (txnid || bookingId) {
      query = { $or: [{ payuTxnId: txnid || bookingId }, { bookingId: bookingId || txnid }] };
    } else {
      query = { status: "PENDING" };
    }

    const bookingsToSync = await Booking.find(query).limit(50);
    if (bookingsToSync.length === 0) {
      return res.json({ success: true, message: "No bookings available to sync.", updatedCount: 0 });
    }

    const txnIdsArray = bookingsToSync.map((b) => b.payuTxnId).filter(Boolean);
    if (txnIdsArray.length === 0) {
      return res.json({ success: true, message: "No valid PayU transaction IDs found.", updatedCount: 0 });
    }

    const var1Str = txnIdsArray.join("|");
    const command = "verify_payment";
    const crypto = require("crypto");
    const hashSeq = `${key}|${command}|${var1Str}|${salt}`;
    const hash = crypto.createHash("sha512").update(hashSeq).digest("hex");

    const params = new URLSearchParams();
    params.append("key", key);
    params.append("command", command);
    params.append("var1", var1Str);
    params.append("hash", hash);

    const payuRes = await fetch("https://info.payu.in/merchant/postfinalpage.php?form=2", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString()
    });

    const payuData = await payuRes.json();
    let updatedCount = 0;
    const results = [];

    if (payuData && payuData.transaction_details) {
      for (const b of bookingsToSync) {
        const details = payuData.transaction_details[b.payuTxnId];
        if (details) {
          const statusStr = (details.status || "").toLowerCase();
          const unmapped = (details.unmappedstatus || "").toLowerCase();

          let newStatus = b.status;
          if (statusStr === "success" || unmapped === "captured") {
            newStatus = "PAID";
          } else if (statusStr === "usercancelled" || unmapped === "usercancelled" || statusStr === "cancelled") {
            newStatus = "CANCELLED";
          } else if (statusStr === "failure" || statusStr === "failed" || unmapped === "failed") {
            newStatus = "FAILED";
          }

          b.payuStatus = details.status || b.payuStatus;
          b.payuUnmappedStatus = details.unmappedstatus || b.payuUnmappedStatus;
          b.paymentMode = details.mode || details.card_type || details.bankcode || b.paymentMode;
          b.bankRefNum = details.bank_ref_num || b.bankRefNum;
          b.payuErrorMsg = details.error_Message || details.field9 || b.payuErrorMsg;
          if (details.mihpayid) b.payuMihpayid = details.mihpayid;

          if (newStatus !== b.status) {
            b.status = newStatus;
            if (newStatus === "PAID" && !b.paidAt) b.paidAt = new Date();
            updatedCount++;
          }

          await b.save();
          results.push({ bookingId: b.bookingId, status: b.status, mode: b.paymentMode, bankRefNum: b.bankRefNum });
        }
      }
    }

    res.json({
      success: true,
      message: `Checked ${bookingsToSync.length} booking(s) with PayU servers. Updated ${updatedCount} status(es).`,
      updatedCount,
      results
    });
  } catch (error) {
    console.error("Error syncing PayU status in admin:", error);
    res.status(500).json({ error: error.message || "Failed to sync status with PayU" });
  }
});

// DELETE /api/admin/:resource/:id
router.delete("/:resource/:id", async (req, res) => {
  try {
    const Model = models[req.params.resource];
    if (!Model) return res.status(404).json({ error: "Unknown resource" });
    await connectDB();
    await Model.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;

import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { adminSupabase } from "@/lib/supabase/admin";
import { checkRateLimit, rateLimitResponseInit } from "@/lib/rate-limit";

const categories = [
  "education",
  "healthcare",
  "water_sanitation",
  "roads_transport",
  "electricity",
  "security",
  "environment",
  "public_services",
  "youth_development",
  "other",
];

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}


export async function GET() {
  try {
    const { data, error } = await adminSupabase
      .from("electoral_areas")
      .select("id, name, parent_id, area_type")
      .eq("publication_status", "published")
      .in("area_type", ["state", "lga", "ward"])
      .order("name");

    if (error) {
      console.error("Community issue location loading error:", error.message);
      return NextResponse.json(
        { error: "Unable to load location information." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { areas: data ?? [] },
      {
        headers: {
          "Cache-Control":
            "public, max-age=0, s-maxage=300, stale-while-revalidate=3600",
        },
      }
    );
  } catch (error) {
    console.error("Community issue location GET error:", error);

    return NextResponse.json(
      { error: "Unable to load location options." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Honeypot: silently accept bot submissions without storing them.
    if (body.website) {
      return NextResponse.json({ success: true });
    }

    const category =
      typeof body.category === "string" ? body.category.trim() : "";
    const title =
      typeof body.title === "string" ? body.title.trim() : "";
    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";
    const state =
      typeof body.state === "string" ? body.state.trim() : "";
    const lga = typeof body.lga === "string" ? body.lga.trim() : "";
    const ward =
      typeof body.ward === "string" ? body.ward.trim() : "";
    const community =
      typeof body.community === "string" ? body.community.trim() : "";
    const locationDescription =
      typeof body.location_description === "string"
        ? body.location_description.trim()
        : "";
    const reporterName =
      typeof body.reporter_name === "string"
        ? body.reporter_name.trim()
        : "";

    if (!categories.includes(category)) {
      return NextResponse.json(
        { error: "Please select a valid issue category." },
        { status: 400 }
      );
    }

    if (title.length < 5 || title.length > 150) {
      return NextResponse.json(
        { error: "The title must be between 5 and 150 characters." },
        { status: 400 }
      );
    }

    if (description.length < 20 || description.length > 5000) {
      return NextResponse.json(
        { error: "The description must be between 20 and 5,000 characters." },
        { status: 400 }
      );
    }

    if (state.length < 2 || state.length > 100 ||
        lga.length < 2 || lga.length > 100) {
      return NextResponse.json(
        { error: "Please provide a valid state and LGA." },
        { status: 400 }
      );
    }

    if (reporterName.length > 100) {
      return NextResponse.json(
        { error: "Your name must not exceed 100 characters." },
        { status: 400 }
      );
    }

    if (
      ward.length > 100 ||
      community.length > 150 ||
      locationDescription.length > 300
    ) {
      return NextResponse.json(
        { error: "One or more location fields are too long." },
        { status: 400 }
      );
    }

    // Same bucket name as before, so existing per-IP counts carry over.
    const rateLimit = await checkRateLimit(
      request,
      "community-issues",
      5,
      "You have reached the submission limit. Please try again in an hour."
    );

    if (!rateLimit.allowed) {
      const { body, init } = rateLimitResponseInit(rateLimit);
      return NextResponse.json(body, init);
    }

    // The reference identifies the report; the secret token authorises tracking.
    const referenceCode =
      `AMI-${new Date().getFullYear()}-${randomBytes(5).toString("hex").toUpperCase()}`;
    const trackingToken = randomBytes(32).toString("hex");

    const { error: insertError } = await adminSupabase
      .from("community_issues")
      .insert({
        reference_code: referenceCode,
        tracking_token_hash: hashToken(trackingToken),
        category,
        title,
        description,
        state,
        lga,
        ward: ward || null,
        community: community || null,
        location_description: locationDescription || null,
        reporter_name: reporterName || null,
        status: "submitted",
      });

    if (insertError) {
      console.error("Community issue insert failed:", insertError.message);
      return NextResponse.json(
        { error: "Your issue could not be submitted. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Your community issue has been submitted for review.",
      referenceCode,
      trackingToken,
    });
  } catch (error) {
    console.error("Community issue submission error:", error);
    return NextResponse.json(
      { error: "Invalid submission. Please check your information." },
      { status: 400 }
    );
  }
}

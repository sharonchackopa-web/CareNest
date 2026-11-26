require("dotenv").config();

const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");

const demoUsers = [
  {
    name: "Dr. Amara Nair",
    email: "demo.doctor.amara@example.com",
    role: "doctor",
    avatar: "avatar2",
    specialty: "Cardiology",
    experienceYears: 12,
    clinicName: "Harbor Heart Clinic",
    bio: "A caring cardiologist focused on prevention, clear guidance, and helping every patient feel heard.",
    consultationFee: 850,
  },
  {
    name: "Dr. Noah Thomas",
    email: "demo.doctor.noah@example.com",
    role: "doctor",
    avatar: "avatar3",
    specialty: "Family Medicine",
    experienceYears: 9,
    clinicName: "CareNest Family Health",
    bio: "Provides thoughtful, whole-family care, from routine checkups to support with long-term health goals.",
    consultationFee: 600,
  },
  {
    name: "Dr. Leena Kurian",
    email: "demo.doctor.leena@example.com",
    role: "doctor",
    avatar: "avatar4",
    specialty: "Dermatology",
    experienceYears: 7,
    clinicName: "Clearview Skin Centre",
    bio: "Helps patients build confident skin-health routines with practical, personalized treatment plans.",
    consultationFee: 700,
  },
  {
    name: "Asha Mathew",
    email: "demo.patient.asha@example.com",
    role: "patient",
    avatar: "avatar1",
  },
  {
    name: "Daniel Joseph",
    email: "demo.patient.daniel@example.com",
    role: "patient",
    avatar: "avatar2",
  },
  {
    name: "Mira George",
    email: "demo.patient.mira@example.com",
    role: "patient",
    avatar: "avatar3",
  },
  {
    name: "Arjun Philip",
    email: "demo.patient.arjun@example.com",
    role: "patient",
    avatar: "avatar4",
  },
  {
    name: "Sara Thomas",
    email: "demo.patient.sara@example.com",
    role: "patient",
    avatar: "avatar1",
  },
];

function getDatabaseName(uri) {
  try {
    return new URL(uri).pathname.replace(/^\//, "");
  } catch {
    return "";
  }
}

async function seedDemoUsers() {
  const applyChanges = process.argv.includes("--apply");
  const requestedDatabase = process.argv
    .find((argument) => argument.startsWith("--database="))
    ?.slice("--database=".length);

  if (!applyChanges) {
    console.log(`Dry run: ${demoUsers.length} sample accounts are ready.`);
    console.log("No database changes were made. Add --apply to insert missing accounts.");
    return;
  }

  const uri = process.env.MONGODB_URI;
  const actualDatabase = getDatabaseName(uri || "");

  if (!uri) throw new Error("MONGODB_URI is missing from backend/.env.");
  if (!requestedDatabase || requestedDatabase !== actualDatabase) {
    throw new Error("Pass --database=<the database name in MONGODB_URI> to confirm the target.");
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed when NODE_ENV is production.");
  }

  await mongoose.connect(uri);

  let inserted = 0;
  let alreadyPresent = 0;

  try {
    for (const sample of demoUsers) {
      const password = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);
      const result = await User.updateOne(
        { email: sample.email },
        {
          $setOnInsert: {
            ...sample,
            password,
            emailVerified: true,
            emailVerificationOtpHash: null,
            emailVerificationOtpExpiresAt: null,
            isBlocked: false,
          },
        },
        { upsert: true, runValidators: true },
      );

      if (result.upsertedCount === 1) inserted += 1;
      else alreadyPresent += 1;
    }

    console.log(`Database: ${actualDatabase}`);
    console.log(`Sample accounts inserted: ${inserted}`);
    console.log(`Existing sample accounts left unchanged: ${alreadyPresent}`);
    console.log("Sample passwords were randomized and are not available for login.");
  } finally {
    await mongoose.disconnect();
  }
}

seedDemoUsers().catch(async (error) => {
  console.error("Could not seed sample users:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
});

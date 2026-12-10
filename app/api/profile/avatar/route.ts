import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import { uploadImageToR2 } from "@/lib/r2";
import User from "@/models/User";
import Alumnus from "@/models/Alumnus";

export const POST = withRateLimit(
  async (req: NextRequest) => {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json({ error: "Invalid multipart upload." }, { status: 400 });
    }

    const file = formData.get("avatar");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let photoUrl: string;
    try {
      photoUrl = await uploadImageToR2({
        prefix: `avatars/${user.id}`,
        data: buffer,
        contentType: file.type,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Upload failed.";
      const status = msg.includes("not configured") ? 503 : 400;
      return NextResponse.json({ error: msg }, { status });
    }

    await connectDB();
    await User.updateOne({ _id: user.id }, { $set: { image: photoUrl } });
    if (user.alumnusId) {
      await Alumnus.updateOne({ _id: user.alumnusId }, { $set: { photoUrl } });
    }

    return NextResponse.json({ success: true, photoUrl });
  },
  { key: "profile:avatar", maxRequests: 10, window: "15 m" }
);

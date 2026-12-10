import type { Types } from "mongoose";
import { getMongoClient } from "@/lib/mongodb";
import Alumnus from "@/models/Alumnus";
import AppToken from "@/models/AppToken";
import EventRsvp from "@/models/EventRsvp";
import User from "@/models/User";

/**
 * Deletes a user account cleanly across related collections and resets any
 * claimed `Alumnus` directory record back to `"approved"` so it remains
 * claimable again.
 */
export async function deleteUserAndCleanup(
  userId: Types.ObjectId,
  alumnusId?: Types.ObjectId | null
): Promise<void> {
  if (alumnusId) {
    await Alumnus.updateOne(
      { _id: alumnusId, verificationStatus: "claimed" },
      { $set: { verificationStatus: "approved" } }
    );
  }

  const db = (await getMongoClient()).db();
  await Promise.all([
    db.collection("accounts").deleteMany({ userId }),
    EventRsvp.deleteMany({ userId }),
    AppToken.deleteMany({ userId }),
    User.deleteOne({ _id: userId }),
  ]);
}

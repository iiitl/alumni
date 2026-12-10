import mongoose, { Schema, Model, Types } from "mongoose";

/**
 * The content of the public Give Back page, edited by admins at /admin/giving.
 * There is a single document, with `_id: "giving"` (see lib/giving.ts).
 */
export interface IGivingPage {
  _id: string;
  account?: {
    holderName?: string;
    bankName?: string;
    accountNumber?: string;
    ifsc?: string;
    branch?: string;
    upiId?: string;
  };
  sections: { title: string; body: string }[];
  updatedBy?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const GivingPageSchema = new Schema<IGivingPage>(
  {
    _id: { type: String, required: true },
    account: {
      holderName: String,
      bankName: String,
      accountNumber: String,
      ifsc: String,
      branch: String,
      upiId: String,
    },
    sections: {
      type: [
        {
          _id: false,
          title: { type: String, required: true },
          body: { type: String, default: "" },
        },
      ],
      default: [],
    },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { collection: "giving_page", timestamps: true }
);

const GivingPage: Model<IGivingPage> =
  mongoose.models.GivingPage || mongoose.model<IGivingPage>("GivingPage", GivingPageSchema);

export default GivingPage;

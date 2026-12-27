import mongoose, { Schema } from "mongoose";

interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  targetRole: string;
  role: "user" | "admin";
  emailVerified: boolean;
  onboardingCompleted: boolean;
  preferences: {
    theme: "light" | "dark" | "system";
    animations: boolean;
    autosave: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    targetRole: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },

    onboardingCompleted: {
      type: Boolean,
      default: false,
    },

    preferences: {
      theme: {
        type: String,
        enum: ["light", "dark", "system"],
        default: "system",
      },

      animations: {
        type: Boolean,
        default: true,
      },

      autosave: {
        type: Boolean,
        default: true,
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const User = mongoose.model<IUser>("User", userSchema);

export type { IUser };
export default User;
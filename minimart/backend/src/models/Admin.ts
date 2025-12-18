import mongoose, { Schema } from 'mongoose';
import bcrypt from 'bcrypt';

export interface NavbarPreferences {
  openOnHover?: boolean; // true = hover, false = click (hamburger menu)
  // Future navbar settings can be added here
}

export interface IAdminDocument extends mongoose.Document {
  username: string;
  password: string;
  favorites: string[];
  navbarPreferences?: NavbarPreferences;
  // Role and access control
  role: 'admin' | 'staff';
  createdBy?: mongoose.Types.ObjectId; // Reference to Admin who created this staff
  isActive: boolean; // For soft deletion
  deletedAt?: Date; // Soft deletion timestamp
  deletedBy?: mongoose.Types.ObjectId; // Reference to Admin who deleted this staff
  // Profile fields
  nickname?: string;
  email?: string;
  phone?: string;
  gender?: 'male' | 'female' | 'other' | 'prefer-not-to-say';
  bio?: string;
  profileImage?: string;
  github?: string;
  linkedin?: string;
  portfolio?: string;
  // Password reset fields
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const AdminSchema = new Schema<IAdminDocument>(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [50, 'Username cannot exceed 50 characters'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Don't return password by default
    },
    favorites: {
      type: [String],
      default: [],
    },
    navbarPreferences: {
      type: {
        openOnHover: {
          type: Boolean,
          default: false, // Default to click mode (hamburger menu)
        },
      },
      default: {},
      _id: false, // Don't create _id for subdocument
    },
    // Role and access control
    role: {
      type: String,
      enum: ['admin', 'staff'],
      default: 'admin',
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    // Profile fields
    nickname: {
      type: String,
      trim: true,
      maxlength: [50, 'Nickname cannot exceed 50 characters'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      sparse: true,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer-not-to-say'],
      default: undefined,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
    },
    profileImage: {
      type: String,
      trim: true,
    },
    github: {
      type: String,
      trim: true,
      sparse: true,
    },
    linkedin: {
      type: String,
      trim: true,
      sparse: true,
    },
    portfolio: {
      type: String,
      trim: true,
      sparse: true,
    },
    // Password reset fields
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
AdminSchema.pre('save', async function (next) {
  // Only hash if password is modified
  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Method to compare password
AdminSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

const Admin = mongoose.model<IAdminDocument>('Admin', AdminSchema);

export default Admin;


export interface LoginDTO {
  username: string;
  password: string;
}

export interface SignupDTO {
  username: string;
  password: string;
  signupSecret?: string;
}

export interface ForgotPasswordDTO {
  username: string;
}

export interface ResetPasswordDTO {
  token: string;
  newPassword: string;
}

export interface UpdateProfileDTO {
  nickname?: string;
  email?: string;
  phone?: string;
  gender?: 'male' | 'female' | 'other' | 'prefer-not-to-say';
  bio?: string;
  profileImage?: string;
  github?: string;
  linkedin?: string;
  portfolio?: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  admin: {
    username: string;
  };
  message?: string;
}

export interface SignupResponse {
  success: boolean;
  token: string;
  admin: {
    username: string;
  };
  message?: string;
}

export interface AuthRequest extends Express.Request {
  admin?: {
    adminId: string;
    username: string;
  };
}

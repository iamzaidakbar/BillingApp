export interface LoginDTO {
  username: string;
  password: string;
}

export interface LoginResponse {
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


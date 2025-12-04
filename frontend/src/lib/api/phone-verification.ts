import { supabaseMFAService } from '@/lib/supabase/mfa';



export interface FactorInfo {
  id: string;
  friendly_name?: string;
  factor_type?: string;
  status?: string;
  phone?: string;
  created_at?: string;
  updated_at?: string;
}

export interface PhoneVerificationEnroll {
  friendly_name: string;
  phone_number: string;
}

export interface PhoneVerificationChallenge {
  factor_id: string;
}

export interface PhoneVerificationVerify {
  factor_id: string;
  challenge_id: string;
  code: string;
}

export interface PhoneVerificationChallengeAndVerify {
  factor_id: string;
  code: string;
}

export interface PhoneVerificationResponse {
  success: boolean;
  message?: string;
  id?: string;
  expires_at?: string;
}

export interface EnrollFactorResponse {
  id: string;
  friendly_name: string;
  phone_number: string;
  qr_code?: string;
  secret?: string;
}

export interface ChallengeResponse {
  id: string;
  expires_at?: string;
}

export interface ListFactorsResponse {
  factors: FactorInfo[];
}

export interface AALResponse {
  current_level?: string;
  next_level?: string;
  current_authentication_methods?: string[];
  // Add action guidance based on AAL status
  action_required?: string;
  message?: string;
  // Phone verification requirement fields
  phone_verification_required?: boolean;
  user_created_at?: string;
  cutoff_date?: string;
  // Computed verification status fields (same as PhoneVerificationStatus)
  verification_required?: boolean;
  is_verified?: boolean;
  factors?: FactorInfo[];
}




export const phoneVerificationService = {
  async enrollPhoneNumber(data: PhoneVerificationEnroll): Promise<EnrollFactorResponse> {
    return {
      id: 'mock-factor',
      friendly_name: data.friendly_name,
      phone_number: data.phone_number,
    };
  },
  async createChallenge(_data: PhoneVerificationChallenge): Promise<ChallengeResponse> {
    return { id: 'mock-challenge', expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString() };
  },
  async verifyChallenge(_data: PhoneVerificationVerify): Promise<PhoneVerificationResponse> {
    return { success: false, message: 'Phone verification not available in local mode' };
  },
  async challengeAndVerify(_data: PhoneVerificationChallengeAndVerify): Promise<PhoneVerificationResponse> {
    return { success: false, message: 'Phone verification not available in local mode' };
  },
  async resendSMS(_factorId: string): Promise<ChallengeResponse> {
    return { id: 'mock-challenge', expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString() };
  },
  async listFactors(): Promise<ListFactorsResponse> {
    return { factors: [] };
  },
  async unenrollFactor(_factorId: string): Promise<PhoneVerificationResponse> {
    return { success: false, message: 'Phone verification not available in local mode' };
  },
  async getAAL(): Promise<AALResponse> {
    return { current_level: null, next_level: null, action_required: 'none', message: 'Local mode' } as AALResponse;
  }
};

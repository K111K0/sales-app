/**
 * Email Template Replacer Utility
 * Handles replacing %PLACEHOLDER% values in email templates
 */

export interface EmailPlaceholders {
  APP_NAME?: string;
  EMAIL?: string;
  USER_NAME?: string;
  VERIFICATION_LINK?: string;
  RESET_LINK?: string;
  LOGIN_URL?: string;
  LINK?: string; // Generic link for Firebase Action URL
}

/**
 * Replace all placeholders in an email template
 * @param template - Email template string with %PLACEHOLDER% values
 * @param placeholders - Object with placeholder values
 * @returns HTML string with replaced values
 */
export const replaceEmailPlaceholders = (
  template: string,
  placeholders: EmailPlaceholders
): string => {
  let result = template;

  // Replace each placeholder
  if (placeholders.APP_NAME) {
    result = result.replace(/%APP_NAME%/g, placeholders.APP_NAME);
  }
  if (placeholders.EMAIL) {
    result = result.replace(/%EMAIL%/g, placeholders.EMAIL);
  }
  if (placeholders.USER_NAME) {
    result = result.replace(/%USER_NAME%/g, placeholders.USER_NAME);
  }
  if (placeholders.VERIFICATION_LINK) {
    result = result.replace(/%VERIFICATION_LINK%/g, placeholders.VERIFICATION_LINK);
  }
  if (placeholders.RESET_LINK) {
    result = result.replace(/%RESET_LINK%/g, placeholders.RESET_LINK);
  }
  if (placeholders.LOGIN_URL) {
    result = result.replace(/%LOGIN_URL%/g, placeholders.LOGIN_URL);
  }
  if (placeholders.LINK) {
    result = result.replace(/%LINK%/g, placeholders.LINK);
  }

  return result;
};

/**
 * Build Firebase password reset URL
 * This is the URL that Firebase will use as the custom action URL
 * @param appUrl - Base URL of your application (e.g., https://yourdomain.com)
 * @returns URL for Firebase custom action URL setting
 */
export const buildPasswordResetUrl = (appUrl: string): string => {
  // Firebase will append ?mode=resetPassword&oobCode=XXX&apiKey=XXX automatically
  return `${appUrl.replace(/\/$/, '')}?mode=resetPassword`;
};

/**
 * Build Firebase email verification URL
 * @param appUrl - Base URL of your application
 * @returns URL for Firebase custom action URL setting
 */
export const buildEmailVerificationUrl = (appUrl: string): string => {
  // Firebase will append ?mode=verifyEmail&oobCode=XXX&apiKey=XXX automatically
  return `${appUrl.replace(/\/$/, '')}?mode=verifyEmail`;
};

/**
 * Firebase Custom Action URL Configuration
 * Add these URLs to Firebase Console > Authentication > Email Templates > Custom Domain
 * 
 * For Password Reset:
 *   https://yourdomain.com?mode=resetPassword
 * 
 * For Email Verification:
 *   https://yourdomain.com?mode=verifyEmail
 * 
 * For Email Change:
 *   https://yourdomain.com?mode=verifyEmail
 * 
 * For Revoke:
 *   https://yourdomain.com?mode=recoverEmail
 */
export default {
  replaceEmailPlaceholders,
  buildPasswordResetUrl,
  buildEmailVerificationUrl,
};

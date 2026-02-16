/**
 * Email Approval Service
 * Checks against Supabase admin.full_admin_users table
 * 
 * NOTE: Legacy Google Sheets integration removed.
 * Now uses new admin schema for user approval.
 */

import { supabase } from '../../../lib/supabase';
import type { AdminInsert, AdminUpdate } from '@/supabase/database.types';

/**
 * Check if an email is approved to register
 * Checks against admin.full_admin_users table
 */
export const isEmailApproved = async (email: string): Promise<boolean> => {
  try {
    const { data, error } = await supabase
      .schema('admin').from('full_admin_users')
      .select('email')
      .eq('email', email.toLowerCase())
      .eq('is_active', true)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') {
        // Not found
        return false;
      }
      console.error('Error checking email approval:', error);
      return false;
    }

    return !!data;
  } catch (error) {
    console.error('Error checking email approval:', error);
    return false;
  }
};

/**
 * Get approved email details
 */
export const getApprovedEmail = async (email: string) => {
  try {
    const { data, error } = await supabase
      .schema('admin').from('full_admin_users')
      .select('*')
      .eq('email', email.toLowerCase())
      .eq('is_active', true)
      .single();

    if (error || !data) return null;
    return data;
  } catch (error) {
    console.error('Error fetching approved email:', error);
    return null;
  }
};

/**
 * Add an email as approved user (Admin only)
 */
export const addApprovedEmail = async (
  email: string, 
  name?: string,
  role?: string
): Promise<void> => {
  try {
    // Check if already exists
    const existing = await isEmailApproved(email);
    if (existing) {
      throw new Error('Ù‡Ø°Ø§ Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ Ù…ÙˆØ¬ÙˆØ¯ Ø¨Ø§Ù„ÙØ¹Ù„');
    }

    const { error } = await supabase
      .schema('admin').from('full_admin_users')
      .insert({
        email: email.toLowerCase(),
        is_active: true,
        created_by: 'admin',
        reason: name || 'Added via admin dashboard'
      } satisfies AdminInsert<'full_admin_users'>);

    if (error) {
      throw new Error(error.message || 'ÙØ´Ù„ ÙÙŠ Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…');
    }
  } catch (error: any) {
    console.error('Error adding approved email:', error);
    throw error;
  }
};

/**
 * Remove an email (deactivate user)
 */
export const removeApprovedEmail = async (email: string): Promise<void> => {
  try {
    const { error } = await supabase
      .schema('admin').from('full_admin_users')
      .update({
        is_active: false,
        deactivated_at: new Date().toISOString(),
        deactivated_reason: 'Removed via admin dashboard'
      } satisfies AdminUpdate<'full_admin_users'>)
      .eq('email', email.toLowerCase());

    if (error) {
      throw new Error(error.message || 'ÙØ´Ù„ ÙÙŠ Ø­Ø°Ù Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…');
    }
  } catch (error: any) {
    console.error('Error removing approved email:', error);
    throw error;
  }
};

/**
 * Get all approved emails from admin schema
 */
export const getAllApprovedEmails = async () => {
  try {
    const { data, error } = await supabase
      .schema('admin').from('full_admin_users')
      .select('id, email, reason, is_active')
      .eq('is_active', true);

    if (error) {
      console.error('Error fetching approved emails:', error);
      return [];
    }

    if (!data || !Array.isArray(data)) return [];

    return data.map((user: any) => ({
      id: user.id,
      email: user.email,
      role: 'admin',
      name: user.email.split('@')[0]
    }));
  } catch (error) {
    console.error('Error fetching approved emails:', error);
    return [];
  }
};


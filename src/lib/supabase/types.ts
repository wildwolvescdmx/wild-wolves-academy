// ============================================================
// Wild Wolves CDMX — Supabase Database Types
// Schema alignment for idempotent offline-first sync operations.
// ============================================================

import type { Division, Position, DominantHand, PlayerCareerStats, Zone14Stats, BiomechanicsFrame } from '@/types/wildwolves';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          client_event_id: string | null;
          email: string | null;
          full_name: string | null;
          jersey_number: number | null;
          division: Division | null;
          position: Position | null;
          dominant_hand: DominantHand | null;
          height_cm: number | null;
          weight_kg: number | null;
          career_stats: PlayerCareerStats | Json | null;
          biomechanics_score: number | null;
          idol_id: string | null;
          avatar_url: string | null;
          status: string | null;
          activation_code: string | null;
          subscription_tier: string | null;
          birth_date: string | null;
          guardian_phone: string | null;
          notes: string | null;
          role: string | null;
          current_tier: string | null;
          financial_status: string | null;
          current_debt_amount: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          client_event_id?: string | null;
          email?: string | null;
          full_name?: string | null;
          jersey_number?: number | null;
          division?: Division | null;
          position?: Position | null;
          dominant_hand?: DominantHand | null;
          height_cm?: number | null;
          weight_kg?: number | null;
          career_stats?: PlayerCareerStats | Json | null;
          biomechanics_score?: number | null;
          idol_id?: string | null;
          avatar_url?: string | null;
          status?: string | null;
          activation_code?: string | null;
          subscription_tier?: string | null;
          birth_date?: string | null;
          guardian_phone?: string | null;
          notes?: string | null;
          role?: string | null;
          current_tier?: string | null;
          financial_status?: string | null;
          current_debt_amount?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
        Relationships: [];
      };

      shooting_sessions: {
        Row: {
          id: string;
          client_event_id: string;
          athlete_id: string;
          session_date: string;
          total_made: number;
          total_attempted: number;
          official_protocol: Json | null;
          biomechanics_notes: string | null;
          biomechanics_feedback: Json | null;
          session_type: string | null;
          coach_id: string | null;
          venue_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          client_event_id: string;
          athlete_id: string;
          session_date?: string;
          total_made?: number;
          total_attempted?: number;
          official_protocol?: Json | null;
          biomechanics_notes?: string | null;
          biomechanics_feedback?: Json | null;
          session_type?: string | null;
          coach_id?: string | null;
          venue_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['shooting_sessions']['Insert']>;
        Relationships: [];
      };

      zone_stats: {
        Row: {
          id: string;
          client_event_id: string;
          session_id: string;
          athlete_id: string;

          paint_made: number;
          paint_attempts: number;
          restricted_rim_made: number;
          restricted_rim_attempts: number;
          short_corner_left_made: number;
          short_corner_left_attempts: number;
          short_corner_right_made: number;
          short_corner_right_attempts: number;

          elbow_left_made: number;
          elbow_left_attempts: number;
          elbow_right_made: number;
          elbow_right_attempts: number;
          mid_center_made: number;
          mid_center_attempts: number;
          mid_left_made: number;
          mid_left_attempts: number;
          mid_right_made: number;
          mid_right_attempts: number;

          spot_corner_left_made: number;
          spot_corner_left_attempts: number;
          spot_wing_left_made: number;
          spot_wing_left_attempts: number;
          spot_top_key_made: number;
          spot_top_key_attempts: number;
          spot_wing_right_made: number;
          spot_wing_right_attempts: number;
          spot_corner_right_made: number;
          spot_corner_right_attempts: number;

          three_corner_left_made: number;
          three_corner_left_attempts: number;
          three_wing_left_made: number;
          three_wing_left_attempts: number;
          three_top_key_made: number;
          three_top_key_attempts: number;
          three_wing_right_made: number;
          three_wing_right_attempts: number;
          three_corner_right_made: number;
          three_corner_right_attempts: number;

          zone_splits: Zone14Stats | Json;
          total_made: number;
          total_attempted: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          client_event_id: string;
          session_id: string;
          athlete_id: string;

          paint_made?: number;
          paint_attempts?: number;
          restricted_rim_made?: number;
          restricted_rim_attempts?: number;
          short_corner_left_made?: number;
          short_corner_left_attempts?: number;
          short_corner_right_made?: number;
          short_corner_right_attempts?: number;

          elbow_left_made?: number;
          elbow_left_attempts?: number;
          elbow_right_made?: number;
          elbow_right_attempts?: number;
          mid_center_made?: number;
          mid_center_attempts?: number;
          mid_left_made?: number;
          mid_left_attempts?: number;
          mid_right_made?: number;
          mid_right_attempts?: number;

          spot_corner_left_made?: number;
          spot_corner_left_attempts?: number;
          spot_wing_left_made?: number;
          spot_wing_left_attempts?: number;
          spot_top_key_made?: number;
          spot_top_key_attempts?: number;
          spot_wing_right_made?: number;
          spot_wing_right_attempts?: number;
          spot_corner_right_made?: number;
          spot_corner_right_attempts?: number;

          three_corner_left_made?: number;
          three_corner_left_attempts?: number;
          three_wing_left_made?: number;
          three_wing_left_attempts?: number;
          three_top_key_made?: number;
          three_top_key_attempts?: number;
          three_wing_right_made?: number;
          three_wing_right_attempts?: number;
          three_corner_right_made?: number;
          three_corner_right_attempts?: number;

          zone_splits?: Zone14Stats | Json;
          total_made?: number;
          total_attempted?: number;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['zone_stats']['Insert']>;
        Relationships: [];
      };

      biomechanics_logs: {
        Row: {
          id: string;
          client_event_id: string;
          session_id: string | null;
          athlete_id: string;
          frame_index: number;
          timestamp_ms: number;
          knee_angle_deg: number;
          elbow_angle_deg: number;
          release_height_ratio: number;
          balance: number;
          hip_rotation_deg: number | null;
          shoulder_alignment_deg: number | null;
          wrist_snap_score: number | null;
          confidence: number;
          raw_frames: BiomechanicsFrame[] | Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          client_event_id: string;
          session_id?: string | null;
          athlete_id: string;
          frame_index?: number;
          timestamp_ms?: number;
          knee_angle_deg?: number;
          elbow_angle_deg?: number;
          release_height_ratio?: number;
          balance?: number;
          hip_rotation_deg?: number | null;
          shoulder_alignment_deg?: number | null;
          wrist_snap_score?: number | null;
          confidence?: number;
          raw_frames?: BiomechanicsFrame[] | Json | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['biomechanics_logs']['Insert']>;
        Relationships: [];
      };

      daily_attendance: {
        Row: {
          id: string;
          client_event_id: string | null;
          student_id: string;
          date: string;
          shift: string;
          status: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          client_event_id?: string | null;
          student_id: string;
          date?: string;
          shift: string;
          status: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['daily_attendance']['Insert']>;
        Relationships: [];
      };

      payment_transactions_history: {
        Row: {
          id: string;
          client_event_id: string | null;
          student_id: string;
          amount_paid: number;
          previous_debt: number;
          remaining_debt: number;
          payment_method: string;
          transaction_type: string;
          notes: string | null;
          venue: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          client_event_id?: string | null;
          student_id: string;
          amount_paid?: number;
          previous_debt?: number;
          remaining_debt?: number;
          payment_method?: string;
          transaction_type?: string;
          notes?: string | null;
          venue?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['payment_transactions_history']['Insert']>;
        Relationships: [];
      };

      detailed_test_records: {
        Row: {
          id: string;
          client_event_id: string | null;
          student_id: string;
          coach_id: string | null;
          evaluation_date: string;
          athletic_level_assessed: string;
          court_laps_count: number | null;
          squats_count: number | null;
          pushups_count: number | null;
          plank_seconds: number | null;
          jump_rope_count: number | null;
          short_range_shots_made: number | null;
          jogging_minutes: number | null;
          stairs_jumps_count: number | null;
          jump_rope_series_count: number | null;
          mid_range_shots_made: number | null;
          elite_jogging_minutes: number | null;
          elite_plank_seconds: number | null;
          elite_jump_rope_count: number | null;
          plyometric_circuit_minutes: number | null;
          three_point_shots_made: number | null;
          half_court_shots_made: number | null;
          overall_ovr: number;
          coach_feedback: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          client_event_id?: string | null;
          student_id: string;
          coach_id?: string | null;
          evaluation_date?: string;
          athletic_level_assessed?: string;
          court_laps_count?: number | null;
          squats_count?: number | null;
          pushups_count?: number | null;
          plank_seconds?: number | null;
          jump_rope_count?: number | null;
          short_range_shots_made?: number | null;
          jogging_minutes?: number | null;
          stairs_jumps_count?: number | null;
          jump_rope_series_count?: number | null;
          mid_range_shots_made?: number | null;
          elite_jogging_minutes?: number | null;
          elite_plank_seconds?: number | null;
          elite_jump_rope_count?: number | null;
          plyometric_circuit_minutes?: number | null;
          three_point_shots_made?: number | null;
          half_court_shots_made?: number | null;
          overall_ovr?: number;
          coach_feedback?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['detailed_test_records']['Insert']>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

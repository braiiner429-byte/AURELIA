import type {
  EnabledModules,
  EventAssetRecord,
  EventConfigVersionRecord,
  EventRecord,
  EventStatus,
  EventType,
  ProfileRecord,
  ThemeConfig,
} from './event.types';
import type {
  CheckInAuditLogRecord,
  CheckInRecord,
  EventTableRecord,
  GuestInvitationContext,
  GuestRecord,
  InvitationGroupRecord,
  InvitationTokenRecord,
  RsvpResponseRecord,
  TableAssignmentRecord,
} from './rsvp.types';
import type { TemplateId } from './template.types';
import type {
  EventMediaSettingsRecord,
  EventStorageUsageRecord,
  GuestMessageRecord,
  MediaModerationLogRecord,
  MediaRecord,
  MemoriesPortalContext,
} from './memories.types';

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRecord;
        Insert: Partial<ProfileRecord> & { id: string };
        Update: Partial<ProfileRecord>;
        Relationships: [];
      };
      events: {
        Row: EventRecord;
        Insert: {
          id?: string;
          owner_id: string;
          slug: string;
          title: string;
          subtitle?: string;
          event_type?: EventType;
          status?: EventStatus;
          event_date?: string | null;
          timezone?: string;
          venue_name?: string;
          venue_address?: string;
          maps_url?: string;
          dress_code?: string;
          template_id?: TemplateId;
          theme_config?: ThemeConfig;
          enabled_modules?: EnabledModules;
          draft_config?: Record<string, unknown>;
          published_config?: Record<string, unknown> | null;
          published_version?: number;
          published_at?: string | null;
          rsvp_deadline?: string | null;
          table_welcome_note?: string;
          require_guest_pin?: boolean;
          is_test_data?: boolean;
        };
        Update: Partial<Omit<EventRecord, 'id' | 'owner_id' | 'created_at' | 'updated_at'>>;
        Relationships: [];
      };
      event_assets: {
        Row: EventAssetRecord;
        Insert: {
          id?: string;
          event_id: string;
          uploaded_by: string;
          storage_path: string;
          asset_kind: EventAssetRecord['asset_kind'];
          mime_type: string;
          file_size: number;
        };
        Update: Partial<EventAssetRecord>;
        Relationships: [];
      };
      event_config_versions: {
        Row: EventConfigVersionRecord;
        Insert: {
          id?: string;
          event_id: string;
          version_number: number;
          action: EventConfigVersionRecord['action'];
          config_snapshot: Record<string, unknown>;
          created_by: string;
        };
        Update: Partial<EventConfigVersionRecord>;
        Relationships: [];
      };
      invitation_groups: {
        Row: InvitationGroupRecord;
        Insert: {
          id?: string;
          event_id: string;
          group_name: string;
          group_type?: InvitationGroupRecord['group_type'];
          category_label?: string;
          authorized_quota?: number;
          contact_phone?: string;
          contact_email?: string;
          notes?: string;
          is_test_data?: boolean;
        };
        Update: Partial<Omit<InvitationGroupRecord, 'id' | 'event_id' | 'created_at' | 'updated_at'>>;
        Relationships: [];
      };
      guests: {
        Row: GuestRecord;
        Insert: {
          id?: string;
          event_id: string;
          group_id: string;
          full_name: string;
          normalized_name?: string;
          role_in_group?: GuestRecord['role_in_group'];
          is_minor?: boolean;
          dietary_notes?: string;
          attendance_status?: GuestRecord['attendance_status'];
          phone?: string;
          email?: string;
        };
        Update: Partial<Omit<GuestRecord, 'id' | 'event_id' | 'group_id' | 'created_at' | 'updated_at'>>;
        Relationships: [];
      };
      invitation_tokens: {
        Row: InvitationTokenRecord;
        Insert: {
          id?: string;
          event_id: string;
          group_id: string;
          token_value: string;
          token_hash: string;
          is_active?: boolean;
        };
        Update: Partial<InvitationTokenRecord>;
        Relationships: [];
      };
      rsvp_responses: {
        Row: RsvpResponseRecord;
        Insert: Partial<RsvpResponseRecord> & { event_id: string; group_id: string };
        Update: Partial<RsvpResponseRecord>;
        Relationships: [];
      };
      event_tables: {
        Row: EventTableRecord;
        Insert: {
          id?: string;
          event_id: string;
          table_number: number;
          table_name: string;
          capacity?: number;
          notes?: string;
        };
        Update: Partial<Omit<EventTableRecord, 'id' | 'event_id' | 'created_at' | 'updated_at'>>;
        Relationships: [];
      };
      table_assignments: {
        Row: TableAssignmentRecord;
        Insert: {
          id?: string;
          event_id: string;
          table_id: string;
          guest_id: string;
          seat_note?: string;
        };
        Update: Partial<TableAssignmentRecord>;
        Relationships: [];
      };
      check_ins: {
        Row: CheckInRecord;
        Insert: Partial<CheckInRecord> & {
          event_id: string;
          guest_id: string;
          group_id: string;
          checked_in_by: string;
        };
        Update: Partial<CheckInRecord>;
        Relationships: [];
      };
      check_in_audit_logs: {
        Row: CheckInAuditLogRecord;
        Insert: {
          event_id: string;
          guest_id: string;
          action: CheckInAuditLogRecord['action'];
          reason?: string;
          performed_by: string;
        };
        Update: Partial<CheckInAuditLogRecord>;
        Relationships: [];
      };
      event_media_settings: {
        Row: EventMediaSettingsRecord;
        Insert: Partial<EventMediaSettingsRecord> & { event_id: string };
        Update: Partial<EventMediaSettingsRecord>;
        Relationships: [];
      };
      event_storage_usage: {
        Row: EventStorageUsageRecord;
        Insert: Partial<EventStorageUsageRecord> & { event_id: string };
        Update: Partial<EventStorageUsageRecord>;
        Relationships: [];
      };
      media: {
        Row: MediaRecord;
        Insert: Partial<MediaRecord>;
        Update: Partial<MediaRecord>;
        Relationships: [];
      };
      media_moderation_logs: {
        Row: MediaModerationLogRecord;
        Insert: Partial<MediaModerationLogRecord>;
        Update: Partial<MediaModerationLogRecord>;
        Relationships: [];
      };
      messages: {
        Row: GuestMessageRecord;
        Insert: Partial<GuestMessageRecord>;
        Update: Partial<GuestMessageRecord>;
        Relationships: [];
      };
      album_favorites: {
        Row: { id: string; event_id: string; media_id: string; user_id: string; created_at: string };
        Insert: { id?: string; event_id: string; media_id: string; user_id: string };
        Update: { id?: string };
        Relationships: [];
      };
      photo_frames: {
        Row: {
          id: string;
          event_id: string | null;
          owner_user_id: string | null;
          is_reusable: boolean;
          name: string;
          family: string;
          format: string;
          width: number;
          height: number;
          storage_path: string | null;
          editable_text: string;
          subtitle_date: string;
          monogram: string;
          primary_color: string;
          accent_color: string;
          text_position: string;
          safe_area: { topPct: number; rightPct: number; bottomPct: number; leftPct: number };
          sort_order: number;
          active: boolean;
          is_default: boolean;
          version: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          event_id?: string | null;
          owner_user_id?: string | null;
          is_reusable?: boolean;
          name: string;
          family?: string;
          format?: string;
          width?: number;
          height?: number;
          storage_path?: string | null;
          editable_text?: string;
          subtitle_date?: string;
          monogram?: string;
          primary_color?: string;
          accent_color?: string;
          text_position?: string;
          safe_area?: Record<string, number>;
          sort_order?: number;
          active?: boolean;
          is_default?: boolean;
          version?: number;
          updated_at?: string;
        };
        Update: {
          name?: string;
          family?: string;
          format?: string;
          width?: number;
          height?: number;
          storage_path?: string | null;
          editable_text?: string;
          subtitle_date?: string;
          monogram?: string;
          primary_color?: string;
          accent_color?: string;
          text_position?: string;
          safe_area?: Record<string, number>;
          sort_order?: number;
          active?: boolean;
          is_default?: boolean;
          version?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      media_reactions: {
        Row: {
          id: string;
          event_id: string;
          media_id: string;
          actor_key: string;
          actor_name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_id: string;
          media_id: string;
          actor_key: string;
          actor_name?: string;
          created_at?: string;
        };
        Update: {
          actor_name?: string;
        };
        Relationships: [];
      };
      media_comments: {
        Row: {
          id: string;
          event_id: string;
          media_id: string;
          author_key: string;
          author_name: string;
          body: string;
          moderation_status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_id: string;
          media_id: string;
          author_key: string;
          author_name: string;
          body: string;
          moderation_status?: string;
          created_at?: string;
        };
        Update: {
          body?: string;
          moderation_status?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      play_individual_settings: { Args: { p_slug: string }; Returns: unknown };
      play_individual_configure: { Args: { p_slug: string; p_enabled: boolean; p_start: string; p_award: string | null; p_prize: string; p_client: boolean }; Returns: undefined };
      play_individual_save_settings: { Args: { p_slug: string; p_trivia: unknown; p_dilemma: unknown; p_phrase: string; p_revision: number }; Returns: undefined };
      play_individual_claim_prize: { Args: { p_event_id: string; p_token: string }; Returns: undefined };
      play_individual_public_summary: { Args: { p_event_id: string }; Returns: unknown };
      play_individual_rehearsal: { Args: { p_slug: string }; Returns: unknown };
      play_individual_create_access_handoff: { Args: { p_event_id: string }; Returns: string };
      play_individual_consume_access_handoff: { Args: { p_slug: string; p_token: string }; Returns: boolean };
      play_individual_validate_rehearsal_pass: { Args: { p_slug: string; p_token: string }; Returns: boolean };
      play_individual_simulate: { Args: { p_slug: string }; Returns: undefined };
      play_individual_join: { Args: { p_event_id: string; p_name: string }; Returns: undefined };
      play_individual_save_moment: {
        Args: { p_event_id: string; p_slot: number; p_media_id: string };
        Returns: unknown;
      };
      play_individual_solve: { Args: { p_event_id: string; p_words: string[] }; Returns: unknown };
      set_play_individual_phrase: { Args: { p_slug: string; p_phrase: string }; Returns: undefined };
      play_individual_phrase_editor: { Args: { p_slug: string }; Returns: unknown };
      play_individual_available: {
        Args: { p_event_id: string };
        Returns: boolean;
      };
      play_individual_invitation_status: {
        Args: { p_event_id: string };
        Returns: unknown;
      };
      play_individual_progress: {
        Args: { p_event_id: string };
        Returns: unknown;
      };
      play_individual_save_answer: {
        Args: { p_event_id: string; p_game: number; p_question: number; p_choice: number };
        Returns: unknown;
      };
      record_media_frame_metadata: {
        Args: {
          p_media_id: string;
          p_frame_id: string | null;
          p_frame_version?: number;
          p_unframed_path?: string | null;
        };
        Returns: undefined;
      };
      duplicate_event: {
        Args: {
          p_source_event_id: string;
          p_new_slug: string;
          p_new_title?: string | null;
        };
        Returns: EventRecord;
      };
      save_event_draft: {
        Args: {
          p_event_id: string;
          p_metadata: Record<string, unknown>;
          p_draft_config: Record<string, unknown>;
          p_record_version?: boolean;
        };
        Returns: EventRecord;
      };
      publish_event: {
        Args: {
          p_event_id: string;
        };
        Returns: EventRecord;
      };
      unpublish_event: {
        Args: {
          p_event_id: string;
        };
        Returns: EventRecord;
      };
      get_event_preview_for_owner: {
        Args: {
          p_event_id: string;
        };
        Returns: EventRecord;
      };
      set_event_access_pin: {
        Args: {
          p_event_id: string;
          p_plain_pin?: string | null;
        };
        Returns: undefined;
      };
      validate_and_grant_guest_access: {
        Args: {
          p_slug: string;
          p_pin?: string | null;
        };
        Returns: Array<{
          event_id: string;
          slug: string;
          title: string;
          subtitle: string;
          event_type: EventType;
          status: EventStatus;
          event_date: string | null;
          timezone: string;
          venue_name: string;
          venue_address: string;
          maps_url: string;
          dress_code: string;
          template_id: TemplateId;
          theme_config: ThemeConfig;
          enabled_modules: EnabledModules;
          published_config: Record<string, unknown> | null;
          published_version: number;
          require_guest_pin: boolean;
          access_granted: boolean;
        }>;
      };
      seed_aurevia_test_events: {
        Args: {
          p_owner_id: string;
        };
        Returns: number;
      };
      generate_group_invitation_token: {
        Args: {
          p_event_id: string;
          p_group_id: string;
        };
        Returns: string;
      };
      revoke_group_invitation_token: {
        Args: {
          p_event_id: string;
          p_group_id: string;
        };
        Returns: undefined;
      };
      get_guest_invitation_by_token: {
        Args: {
          p_slug: string;
          p_token: string;
        };
        Returns: GuestInvitationContext;
      };
      submit_guest_rsvp: {
        Args: {
          p_slug: string;
          p_token: string;
          p_decision: string;
          p_attending_member_ids?: string[];
          p_new_companions?: Array<{
            full_name: string;
            is_minor?: boolean;
            dietary_notes?: string;
          }>;
          p_dietary_summary?: string;
          p_guest_message?: string;
          p_data_consent?: boolean;
        };
        Returns: GuestInvitationContext;
      };
      get_simple_guest_rsvp: {
        Args: { p_slug: string };
        Returns: {
          deadline: string | null;
          deadline_passed: boolean;
          thank_you_message: string;
          response: {
            decision: 'confirmed' | 'declined';
            name: string;
            companions: string[];
            submitted_at: string;
          } | null;
        };
      };
      submit_simple_guest_rsvp: {
        Args: {
          p_slug: string;
          p_name: string;
          p_decision: string;
          p_companions?: string[];
          p_data_consent?: boolean;
        };
        Returns: {
          deadline: string | null;
          deadline_passed: boolean;
          thank_you_message: string;
          response: {
            decision: 'confirmed' | 'declined';
            name: string;
            companions: string[];
            submitted_at: string;
          } | null;
        };
      };
      admin_correct_simple_guest_rsvp: {
        Args: { p_event_id: string; p_group_id: string; p_decision: string };
        Returns: undefined;
      };
      assign_guest_to_table: {
        Args: {
          p_event_id: string;
          p_guest_id: string;
          p_table_id?: string | null;
          p_seat_note?: string;
        };
        Returns: undefined;
      };
      perform_guest_check_in: {
        Args: {
          p_event_id: string;
          p_guest_id: string;
          p_method?: string;
          p_reason?: string;
        };
        Returns: CheckInRecord;
      };
      revert_guest_check_in: {
        Args: {
          p_event_id: string;
          p_guest_id: string;
          p_reason?: string;
        };
        Returns: CheckInRecord;
      };
      resolve_check_in_by_token: {
        Args: {
          p_event_id: string;
          p_token: string;
        };
        Returns: {
          group: {
            id: string;
            group_name: string;
            authorized_quota: number;
            category_label: string;
          };
          guests: Array<{
            id: string;
            full_name: string;
            role_in_group: 'primary' | 'companion';
            attendance_status: 'pending' | 'confirmed' | 'declined';
            table_number: number | null;
            table_name: string | null;
            check_in_status: 'pending' | 'checked_in' | 'reverted';
            checked_in_at: string | null;
          }>;
        };
      };
      get_memories_portal_context: {
        Args: { p_slug: string; p_token?: string | null; p_table_number?: number | null };
        Returns: MemoriesPortalContext;
      };
      initiate_media_upload: {
        Args: {
          p_slug: string;
          p_mime_type: string;
          p_expected_bytes: number;
          p_file_sha256: string;
          p_participant_name?: string;
          p_consent_accepted?: boolean;
          p_table_id?: string | null;
          p_invitation_group_id?: string | null;
        };
        Returns: {
          upload_id: string;
          media_id: string;
          event_id: string;
          original_path: string;
          thumb_path: string;
        };
      };
      complete_media_upload: {
        Args: {
          p_upload_id: string;
          p_width?: number;
          p_height?: number;
          p_thumb_width?: number;
          p_thumb_height?: number;
          p_caption?: string;
          p_is_minor_protected?: boolean;
        };
        Returns: { media_id: string; moderation_status: string; file_size_bytes: number };
      };
      abort_media_upload: {
        Args: { p_upload_id: string };
        Returns: undefined;
      };
      cleanup_incomplete_media_uploads: {
        Args: { p_event_id: string };
        Returns: {
          expired_uploads_marked: number;
          orphan_objects: Array<{ path: string; size_bytes: number; created_at: string }>;
        };
      };
      moderate_media_batch: {
        Args: { p_event_id: string; p_media_ids: string[]; p_action: string; p_note?: string };
        Returns: { affected: number; deleted_paths: string[] };
      };
      list_approved_gallery_media: {
        Args: {
          p_slug: string;
          p_table_id?: string | null;
          p_featured_only?: boolean;
          p_limit?: number;
          p_offset?: number;
        };
        Returns: Record<string, unknown>;
      };
      submit_guest_message: {
        Args: {
          p_slug: string;
          p_author_name: string;
          p_message_text: string;
          p_signature_data_url?: string;
          p_consent_accepted?: boolean;
          p_table_id?: string | null;
          p_invitation_group_id?: string | null;
        };
        Returns: { id: string; moderation_status: string };
      };
      moderate_guest_message: {
        Args: { p_event_id: string; p_message_id: string; p_action: string };
        Returns: undefined;
      };
      toggle_media_reaction: {
        Args: {
          p_slug: string;
          p_media_id: string;
          p_actor_key: string;
          p_actor_name?: string;
        };
        Returns: { liked: boolean; count: number };
      };
      add_media_comment: {
        Args: {
          p_slug: string;
          p_media_id: string;
          p_author_key: string;
          p_author_name: string;
          p_body: string;
        };
        Returns: {
          id: string;
          event_id: string;
          media_id: string;
          author_key: string;
          author_name: string;
          body: string;
          moderation_status: string;
          created_at: string;
        };
      };
      delete_own_media_comment: {
        Args: {
          p_comment_id: string;
          p_author_key: string;
        };
        Returns: boolean;
      };
      get_play_v2_session_status: {
        Args: { p_slug: string };
        Returns: {
          event_id: string;
          session_status: 'idle' | 'running' | 'paused' | 'closed';
          started_at: string | null;
          paused_at: string | null;
          closed_at: string | null;
          updated_at: string | null;
        };
      };
      set_play_v2_session_status: {
        Args: {
          p_slug: string;
          p_next_status: 'idle' | 'running' | 'paused' | 'closed';
          p_dj_token?: string | null;
        };
        Returns: {
          event_id: string;
          session_status: 'idle' | 'running' | 'paused' | 'closed';
          started_at: string | null;
          paused_at: string | null;
          closed_at: string | null;
          updated_at: string | null;
        };
      };
      get_authorized_play_operator_config: {
        Args: {
          p_slug: string;
          p_role: 'dj' | 'tv';
          p_token?: string | null;
        };
        Returns: Record<string, unknown>;
      };
      list_event_client_access: {
        Args: { p_event_id: string };
        Returns: Array<{
          user_id: string;
          email: string;
          full_name: string;
          email_verified: boolean;
          granted_at: string;
        }>;
      };
      grant_event_client_access: {
        Args: { p_event_id: string; p_email: string };
        Returns: { user_id: string; email: string; granted_at: string };
      };
      revoke_event_client_access: {
        Args: { p_event_id: string; p_user_id: string };
        Returns: undefined;
      };
      get_client_celebration_portal: {
        Args: { p_slug: string };
        Returns: Record<string, unknown>;
      };
      get_client_celebration_rsvp: {
        Args: { p_slug: string };
        Returns: Record<string, unknown>;
      };
      get_admin_play_auto_setup: {
        Args: { p_slug: string };
        Returns: Record<string, unknown>;
      };
      set_admin_play_auto_setup: {
        Args: {
          p_slug: string;
          p_enabled: boolean;
          p_start_at: string | null;
        };
        Returns: Record<string, unknown>;
      };
      save_client_celebration_play_draft: {
        Args: {
          p_slug: string;
          p_expected_updated_at: string | null;
          p_payload: Record<string, unknown>;
          p_summary?: string;
        };
        Returns: { updated_at: string; preparation_status: string };
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

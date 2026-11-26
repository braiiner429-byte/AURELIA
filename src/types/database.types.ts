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
import type { TemplateId } from './template.types';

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
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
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
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

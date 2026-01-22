export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      active_sessions: {
        Row: {
          created_at: string | null
          current_route: string | null
          device_fingerprint: string | null
          device_name: string | null
          device_type: string | null
          id: string
          ip_address: string | null
          is_current: boolean | null
          last_activity: string | null
          location: string | null
          session_id: string
          user_id: string
          workspace_mode: string | null
        }
        Insert: {
          created_at?: string | null
          current_route?: string | null
          device_fingerprint?: string | null
          device_name?: string | null
          device_type?: string | null
          id?: string
          ip_address?: string | null
          is_current?: boolean | null
          last_activity?: string | null
          location?: string | null
          session_id: string
          user_id: string
          workspace_mode?: string | null
        }
        Update: {
          created_at?: string | null
          current_route?: string | null
          device_fingerprint?: string | null
          device_name?: string | null
          device_type?: string | null
          id?: string
          ip_address?: string | null
          is_current?: boolean | null
          last_activity?: string | null
          location?: string | null
          session_id?: string
          user_id?: string
          workspace_mode?: string | null
        }
        Relationships: []
      }
      admin_assets: {
        Row: {
          admin_id: string
          category: string | null
          created_at: string | null
          file_name: string
          file_path: string
          file_size: number | null
          file_type: string
          file_url: string | null
          id: string
          tags: string[] | null
        }
        Insert: {
          admin_id: string
          category?: string | null
          created_at?: string | null
          file_name: string
          file_path: string
          file_size?: number | null
          file_type: string
          file_url?: string | null
          id?: string
          tags?: string[] | null
        }
        Update: {
          admin_id?: string
          category?: string | null
          created_at?: string | null
          file_name?: string
          file_path?: string
          file_size?: number | null
          file_type?: string
          file_url?: string | null
          id?: string
          tags?: string[] | null
        }
        Relationships: []
      }
      admin_creations: {
        Row: {
          admin_id: string
          content_type: string
          created_at: string | null
          current_state: Json | null
          history: Json[] | null
          id: string
          is_active: boolean | null
          session_name: string | null
          updated_at: string | null
        }
        Insert: {
          admin_id: string
          content_type: string
          created_at?: string | null
          current_state?: Json | null
          history?: Json[] | null
          id?: string
          is_active?: boolean | null
          session_name?: string | null
          updated_at?: string | null
        }
        Update: {
          admin_id?: string
          content_type?: string
          created_at?: string | null
          current_state?: Json | null
          history?: Json[] | null
          id?: string
          is_active?: boolean | null
          session_name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      admin_emergency_tokens: {
        Row: {
          admin_id: string | null
          bound_ip: string | null
          created_at: string | null
          description: string | null
          expires_at: string
          id: string
          is_single_use: boolean | null
          token_hash: string
          used_at: string | null
        }
        Insert: {
          admin_id?: string | null
          bound_ip?: string | null
          created_at?: string | null
          description?: string | null
          expires_at: string
          id?: string
          is_single_use?: boolean | null
          token_hash: string
          used_at?: string | null
        }
        Update: {
          admin_id?: string | null
          bound_ip?: string | null
          created_at?: string | null
          description?: string | null
          expires_at?: string
          id?: string
          is_single_use?: boolean | null
          token_hash?: string
          used_at?: string | null
        }
        Relationships: []
      }
      admin_project_files: {
        Row: {
          content: string | null
          created_at: string
          file_name: string
          file_path: string
          file_type: string
          id: string
          is_entry_point: boolean | null
          project_id: string
          updated_at: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          file_name: string
          file_path: string
          file_type?: string
          id?: string
          is_entry_point?: boolean | null
          project_id: string
          updated_at?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          file_name?: string
          file_path?: string
          file_type?: string
          id?: string
          is_entry_point?: boolean | null
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_project_files_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "admin_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_project_versions: {
        Row: {
          created_at: string
          css_content: string | null
          description: string | null
          html_content: string | null
          id: string
          js_content: string | null
          project_id: string
          version_name: string | null
          version_number: number
        }
        Insert: {
          created_at?: string
          css_content?: string | null
          description?: string | null
          html_content?: string | null
          id?: string
          js_content?: string | null
          project_id: string
          version_name?: string | null
          version_number: number
        }
        Update: {
          created_at?: string
          css_content?: string | null
          description?: string | null
          html_content?: string | null
          id?: string
          js_content?: string | null
          project_id?: string
          version_name?: string | null
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "admin_project_versions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "admin_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_projects: {
        Row: {
          admin_id: string
          chat_session_id: string | null
          created_at: string
          css_content: string | null
          custom_domain: string | null
          deploy_target: Database["public"]["Enums"]["deploy_target"] | null
          description: string | null
          health_score: number | null
          html_content: string | null
          id: string
          is_published: boolean | null
          js_content: string | null
          last_health_check: string | null
          project_type: Database["public"]["Enums"]["admin_project_type"] | null
          published_url: string | null
          status: Database["public"]["Enums"]["admin_project_status"] | null
          thumbnail_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          admin_id: string
          chat_session_id?: string | null
          created_at?: string
          css_content?: string | null
          custom_domain?: string | null
          deploy_target?: Database["public"]["Enums"]["deploy_target"] | null
          description?: string | null
          health_score?: number | null
          html_content?: string | null
          id?: string
          is_published?: boolean | null
          js_content?: string | null
          last_health_check?: string | null
          project_type?:
            | Database["public"]["Enums"]["admin_project_type"]
            | null
          published_url?: string | null
          status?: Database["public"]["Enums"]["admin_project_status"] | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          admin_id?: string
          chat_session_id?: string | null
          created_at?: string
          css_content?: string | null
          custom_domain?: string | null
          deploy_target?: Database["public"]["Enums"]["deploy_target"] | null
          description?: string | null
          health_score?: number | null
          html_content?: string | null
          id?: string
          is_published?: boolean | null
          js_content?: string | null
          last_health_check?: string | null
          project_type?:
            | Database["public"]["Enums"]["admin_project_type"]
            | null
          published_url?: string | null
          status?: Database["public"]["Enums"]["admin_project_status"] | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      admin_templates: {
        Row: {
          admin_id: string
          category: string
          created_at: string | null
          css_template: string | null
          description: string | null
          html_template: string
          id: string
          is_featured: boolean | null
          is_public: boolean | null
          js_template: string | null
          name: string
          preview_image: string | null
          tags: string[] | null
          updated_at: string | null
          usage_count: number | null
        }
        Insert: {
          admin_id: string
          category?: string
          created_at?: string | null
          css_template?: string | null
          description?: string | null
          html_template: string
          id?: string
          is_featured?: boolean | null
          is_public?: boolean | null
          js_template?: string | null
          name: string
          preview_image?: string | null
          tags?: string[] | null
          updated_at?: string | null
          usage_count?: number | null
        }
        Update: {
          admin_id?: string
          category?: string
          created_at?: string | null
          css_template?: string | null
          description?: string | null
          html_template?: string
          id?: string
          is_featured?: boolean | null
          is_public?: boolean | null
          js_template?: string | null
          name?: string
          preview_image?: string | null
          tags?: string[] | null
          updated_at?: string | null
          usage_count?: number | null
        }
        Relationships: []
      }
      affiliate_payouts: {
        Row: {
          affiliate_id: string
          amount_cents: number
          created_at: string | null
          id: string
          payout_method: string | null
          payout_reference: string | null
          processed_at: string | null
          status: string | null
        }
        Insert: {
          affiliate_id: string
          amount_cents: number
          created_at?: string | null
          id?: string
          payout_method?: string | null
          payout_reference?: string | null
          processed_at?: string | null
          status?: string | null
        }
        Update: {
          affiliate_id?: string
          amount_cents?: number
          created_at?: string | null
          id?: string
          payout_method?: string | null
          payout_reference?: string | null
          processed_at?: string | null
          status?: string | null
        }
        Relationships: []
      }
      affiliate_referrals: {
        Row: {
          affiliate_id: string
          commission_earned_cents: number | null
          commission_paid_cents: number | null
          commission_rate: number | null
          converted_at: string | null
          created_at: string | null
          first_click_at: string | null
          id: string
          metadata: Json | null
          paid_at: string | null
          referral_code: string
          referred_user_id: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          affiliate_id: string
          commission_earned_cents?: number | null
          commission_paid_cents?: number | null
          commission_rate?: number | null
          converted_at?: string | null
          created_at?: string | null
          first_click_at?: string | null
          id?: string
          metadata?: Json | null
          paid_at?: string | null
          referral_code: string
          referred_user_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          affiliate_id?: string
          commission_earned_cents?: number | null
          commission_paid_cents?: number | null
          commission_rate?: number | null
          converted_at?: string | null
          created_at?: string | null
          first_click_at?: string | null
          id?: string
          metadata?: Json | null
          paid_at?: string | null
          referral_code?: string
          referred_user_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      agent_collaboration_log: {
        Row: {
          action_requested: string | null
          collaboration_type: string
          completed_at: string | null
          context: Json | null
          created_at: string | null
          from_agent: string
          id: string
          result: Json | null
          status: string | null
          to_agent: string
        }
        Insert: {
          action_requested?: string | null
          collaboration_type: string
          completed_at?: string | null
          context?: Json | null
          created_at?: string | null
          from_agent: string
          id?: string
          result?: Json | null
          status?: string | null
          to_agent: string
        }
        Update: {
          action_requested?: string | null
          collaboration_type?: string
          completed_at?: string | null
          context?: Json | null
          created_at?: string | null
          from_agent?: string
          id?: string
          result?: Json | null
          status?: string | null
          to_agent?: string
        }
        Relationships: []
      }
      agent_graduation_log: {
        Row: {
          agent_id: string
          ceremony_details: Json | null
          created_at: string
          from_stage: Database["public"]["Enums"]["evolution_stage"]
          graduation_metrics: Json | null
          id: string
          knowledge_transferred: Json | null
          successor_agent_id: string | null
          to_stage: Database["public"]["Enums"]["evolution_stage"]
        }
        Insert: {
          agent_id: string
          ceremony_details?: Json | null
          created_at?: string
          from_stage: Database["public"]["Enums"]["evolution_stage"]
          graduation_metrics?: Json | null
          id?: string
          knowledge_transferred?: Json | null
          successor_agent_id?: string | null
          to_stage: Database["public"]["Enums"]["evolution_stage"]
        }
        Update: {
          agent_id?: string
          ceremony_details?: Json | null
          created_at?: string
          from_stage?: Database["public"]["Enums"]["evolution_stage"]
          graduation_metrics?: Json | null
          id?: string
          knowledge_transferred?: Json | null
          successor_agent_id?: string | null
          to_stage?: Database["public"]["Enums"]["evolution_stage"]
        }
        Relationships: []
      }
      agent_health_metrics: {
        Row: {
          agent_id: string
          id: string
          measured_at: string | null
          metadata: Json | null
          metric_type: string
          metric_value: number
          sample_window: string | null
        }
        Insert: {
          agent_id: string
          id?: string
          measured_at?: string | null
          metadata?: Json | null
          metric_type: string
          metric_value: number
          sample_window?: string | null
        }
        Update: {
          agent_id?: string
          id?: string
          measured_at?: string | null
          metadata?: Json | null
          metric_type?: string
          metric_value?: number
          sample_window?: string | null
        }
        Relationships: []
      }
      agent_knowledge_base: {
        Row: {
          agent_lineage: string
          confidence: number
          created_at: string
          discovered_by: string
          generation_discovered: number
          id: string
          is_deprecated: boolean | null
          is_promoted: boolean | null
          knowledge_key: string
          knowledge_type: Database["public"]["Enums"]["knowledge_type"]
          knowledge_value: Json
          success_rate: number | null
          updated_at: string
          usage_count: number
        }
        Insert: {
          agent_lineage: string
          confidence?: number
          created_at?: string
          discovered_by: string
          generation_discovered?: number
          id?: string
          is_deprecated?: boolean | null
          is_promoted?: boolean | null
          knowledge_key: string
          knowledge_type: Database["public"]["Enums"]["knowledge_type"]
          knowledge_value: Json
          success_rate?: number | null
          updated_at?: string
          usage_count?: number
        }
        Update: {
          agent_lineage?: string
          confidence?: number
          created_at?: string
          discovered_by?: string
          generation_discovered?: number
          id?: string
          is_deprecated?: boolean | null
          is_promoted?: boolean | null
          knowledge_key?: string
          knowledge_type?: Database["public"]["Enums"]["knowledge_type"]
          knowledge_value?: Json
          success_rate?: number | null
          updated_at?: string
          usage_count?: number
        }
        Relationships: []
      }
      agent_learning_signals: {
        Row: {
          agent_id: string
          confidence_delta: number | null
          context: Json | null
          created_at: string
          id: string
          outcome_positive: boolean | null
          pattern_category: string | null
          pattern_fingerprint: string | null
          signal_type: string
        }
        Insert: {
          agent_id: string
          confidence_delta?: number | null
          context?: Json | null
          created_at?: string
          id?: string
          outcome_positive?: boolean | null
          pattern_category?: string | null
          pattern_fingerprint?: string | null
          signal_type: string
        }
        Update: {
          agent_id?: string
          confidence_delta?: number | null
          context?: Json | null
          created_at?: string
          id?: string
          outcome_positive?: boolean | null
          pattern_category?: string | null
          pattern_fingerprint?: string | null
          signal_type?: string
        }
        Relationships: []
      }
      agent_peer_feedback: {
        Row: {
          acknowledged: boolean | null
          collaboration_id: string | null
          created_at: string | null
          feedback_text: string | null
          feedback_type: string | null
          from_agent: string
          id: string
          rating: number | null
          to_agent: string
        }
        Insert: {
          acknowledged?: boolean | null
          collaboration_id?: string | null
          created_at?: string | null
          feedback_text?: string | null
          feedback_type?: string | null
          from_agent: string
          id?: string
          rating?: number | null
          to_agent: string
        }
        Update: {
          acknowledged?: boolean | null
          collaboration_id?: string | null
          created_at?: string | null
          feedback_text?: string | null
          feedback_type?: string | null
          from_agent?: string
          id?: string
          rating?: number | null
          to_agent?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_peer_feedback_collaboration_id_fkey"
            columns: ["collaboration_id"]
            isOneToOne: false
            referencedRelation: "agent_collaboration_log"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_pending_actions: {
        Row: {
          action_type: string
          agent: string
          claimed_at: string | null
          completed_at: string | null
          created_at: string | null
          expires_at: string | null
          id: string
          payload: Json | null
          priority: number | null
          result: Json | null
          status: string | null
          target: string
          target_id: string | null
        }
        Insert: {
          action_type: string
          agent: string
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string | null
          expires_at?: string | null
          id?: string
          payload?: Json | null
          priority?: number | null
          result?: Json | null
          status?: string | null
          target: string
          target_id?: string | null
        }
        Update: {
          action_type?: string
          agent?: string
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string | null
          expires_at?: string | null
          id?: string
          payload?: Json | null
          priority?: number | null
          result?: Json | null
          status?: string | null
          target?: string
          target_id?: string | null
        }
        Relationships: []
      }
      agent_shared_context: {
        Row: {
          context_key: string
          context_type: string
          context_value: Json
          created_at: string | null
          created_by: string
          expires_at: string | null
          id: string
          last_updated_by: string
          updated_at: string | null
          version: number | null
        }
        Insert: {
          context_key: string
          context_type: string
          context_value: Json
          created_at?: string | null
          created_by: string
          expires_at?: string | null
          id?: string
          last_updated_by: string
          updated_at?: string | null
          version?: number | null
        }
        Update: {
          context_key?: string
          context_type?: string
          context_value?: Json
          created_at?: string | null
          created_by?: string
          expires_at?: string | null
          id?: string
          last_updated_by?: string
          updated_at?: string | null
          version?: number | null
        }
        Relationships: []
      }
      agent_usage_log: {
        Row: {
          agent_id: string
          agent_type: string
          ai_model: string | null
          bandwidth_bytes: number | null
          created_at: string | null
          error_message: string | null
          execution_time_ms: number | null
          function_name: string
          id: string
          invocation_time: string | null
          metadata: Json | null
          storage_bytes_used: number | null
          success: boolean | null
          tokens_input: number | null
          tokens_output: number | null
          user_id: string | null
        }
        Insert: {
          agent_id: string
          agent_type: string
          ai_model?: string | null
          bandwidth_bytes?: number | null
          created_at?: string | null
          error_message?: string | null
          execution_time_ms?: number | null
          function_name: string
          id?: string
          invocation_time?: string | null
          metadata?: Json | null
          storage_bytes_used?: number | null
          success?: boolean | null
          tokens_input?: number | null
          tokens_output?: number | null
          user_id?: string | null
        }
        Update: {
          agent_id?: string
          agent_type?: string
          ai_model?: string | null
          bandwidth_bytes?: number | null
          created_at?: string | null
          error_message?: string | null
          execution_time_ms?: number | null
          function_name?: string
          id?: string
          invocation_time?: string | null
          metadata?: Json | null
          storage_bytes_used?: number | null
          success?: boolean | null
          tokens_input?: number | null
          tokens_output?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      alexander_configs: {
        Row: {
          alert_dashboard: boolean | null
          alert_email: boolean | null
          alert_sms: boolean | null
          auto_heal_enabled: boolean | null
          auto_heal_severity: string[] | null
          created_at: string | null
          custom_rules: Json | null
          excluded_checks: string[] | null
          id: string
          scan_frequency: string | null
          subscription_id: string
          updated_at: string | null
        }
        Insert: {
          alert_dashboard?: boolean | null
          alert_email?: boolean | null
          alert_sms?: boolean | null
          auto_heal_enabled?: boolean | null
          auto_heal_severity?: string[] | null
          created_at?: string | null
          custom_rules?: Json | null
          excluded_checks?: string[] | null
          id?: string
          scan_frequency?: string | null
          subscription_id: string
          updated_at?: string | null
        }
        Update: {
          alert_dashboard?: boolean | null
          alert_email?: boolean | null
          alert_sms?: boolean | null
          auto_heal_enabled?: boolean | null
          auto_heal_severity?: string[] | null
          created_at?: string | null
          custom_rules?: Json | null
          excluded_checks?: string[] | null
          id?: string
          scan_frequency?: string | null
          subscription_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alexander_configs_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: true
            referencedRelation: "alexander_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      alexander_error_logs: {
        Row: {
          action: string | null
          auto_resolved: boolean | null
          browser_info: Json | null
          created_at: string | null
          endpoint: string | null
          error_code: string | null
          error_message: string
          error_stack: string | null
          error_type: string | null
          id: string
          request_payload: Json | null
          resolution_notes: string | null
          resolved_at: string | null
          severity: string | null
          source: string
          status: string | null
          subscription_id: string | null
          user_id: string
        }
        Insert: {
          action?: string | null
          auto_resolved?: boolean | null
          browser_info?: Json | null
          created_at?: string | null
          endpoint?: string | null
          error_code?: string | null
          error_message: string
          error_stack?: string | null
          error_type?: string | null
          id?: string
          request_payload?: Json | null
          resolution_notes?: string | null
          resolved_at?: string | null
          severity?: string | null
          source: string
          status?: string | null
          subscription_id?: string | null
          user_id: string
        }
        Update: {
          action?: string | null
          auto_resolved?: boolean | null
          browser_info?: Json | null
          created_at?: string | null
          endpoint?: string | null
          error_code?: string | null
          error_message?: string
          error_stack?: string | null
          error_type?: string | null
          id?: string
          request_payload?: Json | null
          resolution_notes?: string | null
          resolved_at?: string | null
          severity?: string | null
          source?: string
          status?: string | null
          subscription_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alexander_error_logs_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "alexander_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      alexander_subscriptions: {
        Row: {
          activated_at: string | null
          created_at: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          last_scan_at: string | null
          next_scan_at: string | null
          project_id: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          tier: Database["public"]["Enums"]["protection_tier"]
          updated_at: string | null
          user_id: string
        }
        Insert: {
          activated_at?: string | null
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          last_scan_at?: string | null
          next_scan_at?: string | null
          project_id?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tier?: Database["public"]["Enums"]["protection_tier"]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          activated_at?: string | null
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          last_scan_at?: string | null
          next_scan_at?: string | null
          project_id?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tier?: Database["public"]["Enums"]["protection_tier"]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alexander_subscriptions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "admin_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      api_key_validation_attempts: {
        Row: {
          attempted_at: string
          id: string
          ip_address: string
          key_prefix: string | null
          success: boolean | null
        }
        Insert: {
          attempted_at?: string
          id?: string
          ip_address: string
          key_prefix?: string | null
          success?: boolean | null
        }
        Update: {
          attempted_at?: string
          id?: string
          ip_address?: string
          key_prefix?: string | null
          success?: boolean | null
        }
        Relationships: []
      }
      api_keys: {
        Row: {
          created_at: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          permissions: Json | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          permissions?: Json | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          permissions?: Json | null
          user_id?: string | null
        }
        Relationships: []
      }
      atlas_evolution: {
        Row: {
          agent_id: string | null
          avg_response_time_ms: number | null
          collaboration_count: number | null
          collaboration_success_rate: number | null
          created_at: string | null
          current_focus: string | null
          evolution_goals: Json | null
          evolution_stage: number | null
          failed_actions: number | null
          id: string
          indexes_created: number | null
          last_evolution_at: string | null
          optimizations_applied: number | null
          performance_improvement_avg: number | null
          queries_analyzed: number | null
          stage_name: string | null
          successful_actions: number | null
          total_actions: number | null
          updated_at: string | null
        }
        Insert: {
          agent_id?: string | null
          avg_response_time_ms?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          indexes_created?: number | null
          last_evolution_at?: string | null
          optimizations_applied?: number | null
          performance_improvement_avg?: number | null
          queries_analyzed?: number | null
          stage_name?: string | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Update: {
          agent_id?: string | null
          avg_response_time_ms?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          indexes_created?: number | null
          last_evolution_at?: string | null
          optimizations_applied?: number | null
          performance_improvement_avg?: number | null
          queries_analyzed?: number | null
          stage_name?: string | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          actor_ip: string | null
          actor_role: string | null
          changes: Json | null
          created_at: string | null
          id: string
          metadata: Json | null
          resource_id: string | null
          resource_type: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          actor_ip?: string | null
          actor_role?: string | null
          changes?: Json | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          resource_id?: string | null
          resource_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_ip?: string | null
          actor_role?: string | null
          changes?: Json | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          resource_id?: string | null
          resource_type?: string | null
        }
        Relationships: []
      }
      aura_creative_patterns: {
        Row: {
          acceptance_count: number | null
          asset_type: string
          first_seen_at: string | null
          id: string
          is_deprecated: boolean | null
          is_promoted: boolean | null
          last_used_at: string | null
          modification_count: number | null
          pattern_category: string
          pattern_fingerprint: string
          pattern_name: string | null
          pattern_parameters: Json | null
          rejection_count: number | null
          success_rate: number | null
          total_uses: number | null
          updated_at: string | null
        }
        Insert: {
          acceptance_count?: number | null
          asset_type: string
          first_seen_at?: string | null
          id?: string
          is_deprecated?: boolean | null
          is_promoted?: boolean | null
          last_used_at?: string | null
          modification_count?: number | null
          pattern_category: string
          pattern_fingerprint: string
          pattern_name?: string | null
          pattern_parameters?: Json | null
          rejection_count?: number | null
          success_rate?: number | null
          total_uses?: number | null
          updated_at?: string | null
        }
        Update: {
          acceptance_count?: number | null
          asset_type?: string
          first_seen_at?: string | null
          id?: string
          is_deprecated?: boolean | null
          is_promoted?: boolean | null
          last_used_at?: string | null
          modification_count?: number | null
          pattern_category?: string
          pattern_fingerprint?: string
          pattern_name?: string | null
          pattern_parameters?: Json | null
          rejection_count?: number | null
          success_rate?: number | null
          total_uses?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      aura_creative_trends: {
        Row: {
          category: string
          created_at: string | null
          id: string
          is_outdated: boolean | null
          last_verified_at: string | null
          relevance_score: number | null
          source_name: string | null
          summary: string | null
          topic: string
          updated_at: string | null
        }
        Insert: {
          category: string
          created_at?: string | null
          id?: string
          is_outdated?: boolean | null
          last_verified_at?: string | null
          relevance_score?: number | null
          source_name?: string | null
          summary?: string | null
          topic: string
          updated_at?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          id?: string
          is_outdated?: boolean | null
          last_verified_at?: string | null
          relevance_score?: number | null
          source_name?: string | null
          summary?: string | null
          topic?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      aura_evolution_log: {
        Row: {
          after_state: Json | null
          before_state: Json | null
          created_at: string | null
          creative_growth_notes: string | null
          evolution_type: string
          id: string
          styles_deprecated: number | null
          styles_promoted: number | null
          success_metrics: Json | null
          trends_integrated: number | null
          trigger: string
          version_tag: string | null
        }
        Insert: {
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string | null
          creative_growth_notes?: string | null
          evolution_type: string
          id?: string
          styles_deprecated?: number | null
          styles_promoted?: number | null
          success_metrics?: Json | null
          trends_integrated?: number | null
          trigger?: string
          version_tag?: string | null
        }
        Update: {
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string | null
          creative_growth_notes?: string | null
          evolution_type?: string
          id?: string
          styles_deprecated?: number | null
          styles_promoted?: number | null
          success_metrics?: Json | null
          trends_integrated?: number | null
          trigger?: string
          version_tag?: string | null
        }
        Relationships: []
      }
      aura_learning_signals: {
        Row: {
          asset_type: string
          brand_id: string | null
          created_at: string | null
          id: string
          iterations_needed: number | null
          learning_weight: number | null
          modification_details: Json | null
          outcome_positive: boolean | null
          prompt_category: string | null
          signal_type: string
          source_user_id: string | null
          style_fingerprint: string | null
          style_signals: Json | null
          time_to_satisfaction: number | null
        }
        Insert: {
          asset_type: string
          brand_id?: string | null
          created_at?: string | null
          id?: string
          iterations_needed?: number | null
          learning_weight?: number | null
          modification_details?: Json | null
          outcome_positive?: boolean | null
          prompt_category?: string | null
          signal_type: string
          source_user_id?: string | null
          style_fingerprint?: string | null
          style_signals?: Json | null
          time_to_satisfaction?: number | null
        }
        Update: {
          asset_type?: string
          brand_id?: string | null
          created_at?: string | null
          id?: string
          iterations_needed?: number | null
          learning_weight?: number | null
          modification_details?: Json | null
          outcome_positive?: boolean | null
          prompt_category?: string | null
          signal_type?: string
          source_user_id?: string | null
          style_fingerprint?: string | null
          style_signals?: Json | null
          time_to_satisfaction?: number | null
        }
        Relationships: []
      }
      aura_memory: {
        Row: {
          accessed_count: number | null
          category: string
          created_at: string | null
          id: string
          importance: number | null
          is_active: boolean | null
          key: string
          last_accessed_at: string | null
          source: string | null
          updated_at: string | null
          value: Json
          version: number | null
        }
        Insert: {
          accessed_count?: number | null
          category?: string
          created_at?: string | null
          id?: string
          importance?: number | null
          is_active?: boolean | null
          key: string
          last_accessed_at?: string | null
          source?: string | null
          updated_at?: string | null
          value: Json
          version?: number | null
        }
        Update: {
          accessed_count?: number | null
          category?: string
          created_at?: string | null
          id?: string
          importance?: number | null
          is_active?: boolean | null
          key?: string
          last_accessed_at?: string | null
          source?: string | null
          updated_at?: string | null
          value?: Json
          version?: number | null
        }
        Relationships: []
      }
      aura_voice_personas: {
        Row: {
          brand_profile_id: string | null
          created_at: string
          description: string | null
          id: string
          is_default: boolean | null
          name: string
          provider: string
          settings: Json | null
          updated_at: string
          user_id: string | null
          voice_id: string
        }
        Insert: {
          brand_profile_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_default?: boolean | null
          name: string
          provider?: string
          settings?: Json | null
          updated_at?: string
          user_id?: string | null
          voice_id: string
        }
        Update: {
          brand_profile_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_default?: boolean | null
          name?: string
          provider?: string
          settings?: Json | null
          updated_at?: string
          user_id?: string | null
          voice_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "aura_voice_personas_brand_profile_id_fkey"
            columns: ["brand_profile_id"]
            isOneToOne: false
            referencedRelation: "brand_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_backups: {
        Row: {
          backup_type: string
          checksum: string | null
          completed_at: string | null
          component_count: number | null
          created_at: string | null
          error_message: string | null
          file_count: number | null
          id: string
          size_bytes: number | null
          status: string | null
          storage_path: string | null
          version_count: number | null
        }
        Insert: {
          backup_type: string
          checksum?: string | null
          completed_at?: string | null
          component_count?: number | null
          created_at?: string | null
          error_message?: string | null
          file_count?: number | null
          id?: string
          size_bytes?: number | null
          status?: string | null
          storage_path?: string | null
          version_count?: number | null
        }
        Update: {
          backup_type?: string
          checksum?: string | null
          completed_at?: string | null
          component_count?: number | null
          created_at?: string | null
          error_message?: string | null
          file_count?: number | null
          id?: string
          size_bytes?: number | null
          status?: string | null
          storage_path?: string | null
          version_count?: number | null
        }
        Relationships: []
      }
      blocked_entities: {
        Row: {
          blocked_by: string
          created_at: string
          entity_type: Database["public"]["Enums"]["blocked_entity_type"]
          entity_value: string
          expires_at: string | null
          id: string
          reason: string
        }
        Insert: {
          blocked_by?: string
          created_at?: string
          entity_type: Database["public"]["Enums"]["blocked_entity_type"]
          entity_value: string
          expires_at?: string | null
          id?: string
          reason: string
        }
        Update: {
          blocked_by?: string
          created_at?: string
          entity_type?: Database["public"]["Enums"]["blocked_entity_type"]
          entity_value?: string
          expires_at?: string | null
          id?: string
          reason?: string
        }
        Relationships: []
      }
      brand_profiles: {
        Row: {
          audio_style: Json
          color_palette: Json
          competitors: string[] | null
          created_at: string
          id: string
          is_active: boolean | null
          logo_url: string | null
          name: string
          project_id: string | null
          target_audience: Json | null
          typography: Json
          updated_at: string
          user_id: string | null
          visual_style: Json
          voice_tone: string[] | null
        }
        Insert: {
          audio_style?: Json
          color_palette?: Json
          competitors?: string[] | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          name?: string
          project_id?: string | null
          target_audience?: Json | null
          typography?: Json
          updated_at?: string
          user_id?: string | null
          visual_style?: Json
          voice_tone?: string[] | null
        }
        Update: {
          audio_style?: Json
          color_palette?: Json
          competitors?: string[] | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          name?: string
          project_id?: string | null
          target_audience?: Json | null
          typography?: Json
          updated_at?: string
          user_id?: string | null
          visual_style?: Json
          voice_tone?: string[] | null
        }
        Relationships: []
      }
      bug_reports: {
        Row: {
          actual_behavior: string | null
          affected_area: string | null
          browser_info: string | null
          cohort_id: string | null
          created_at: string
          credits_awarded: number | null
          description: string
          duplicate_of: string | null
          expected_behavior: string | null
          fixed_in_version: string | null
          id: string
          reporter_id: string
          reviewed_at: string | null
          reviewer_id: string | null
          reviewer_notes: string | null
          screenshot_url: string | null
          severity: string | null
          status: string | null
          steps_to_reproduce: string | null
          title: string
          updated_at: string
          xp_awarded: number | null
        }
        Insert: {
          actual_behavior?: string | null
          affected_area?: string | null
          browser_info?: string | null
          cohort_id?: string | null
          created_at?: string
          credits_awarded?: number | null
          description: string
          duplicate_of?: string | null
          expected_behavior?: string | null
          fixed_in_version?: string | null
          id?: string
          reporter_id: string
          reviewed_at?: string | null
          reviewer_id?: string | null
          reviewer_notes?: string | null
          screenshot_url?: string | null
          severity?: string | null
          status?: string | null
          steps_to_reproduce?: string | null
          title: string
          updated_at?: string
          xp_awarded?: number | null
        }
        Update: {
          actual_behavior?: string | null
          affected_area?: string | null
          browser_info?: string | null
          cohort_id?: string | null
          created_at?: string
          credits_awarded?: number | null
          description?: string
          duplicate_of?: string | null
          expected_behavior?: string | null
          fixed_in_version?: string | null
          id?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewer_id?: string | null
          reviewer_notes?: string | null
          screenshot_url?: string | null
          severity?: string | null
          status?: string | null
          steps_to_reproduce?: string | null
          title?: string
          updated_at?: string
          xp_awarded?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "bug_reports_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "tester_cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bug_reports_duplicate_of_fkey"
            columns: ["duplicate_of"]
            isOneToOne: false
            referencedRelation: "bug_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      build_logs: {
        Row: {
          artifacts: Json | null
          build_number: number
          completed_at: string | null
          error_message: string | null
          id: string
          logs: string[] | null
          project_id: string
          started_at: string | null
          status: string | null
          trigger_type: string | null
          triggered_by: string | null
        }
        Insert: {
          artifacts?: Json | null
          build_number: number
          completed_at?: string | null
          error_message?: string | null
          id?: string
          logs?: string[] | null
          project_id: string
          started_at?: string | null
          status?: string | null
          trigger_type?: string | null
          triggered_by?: string | null
        }
        Update: {
          artifacts?: Json | null
          build_number?: number
          completed_at?: string | null
          error_message?: string | null
          id?: string
          logs?: string[] | null
          project_id?: string
          started_at?: string | null
          status?: string | null
          trigger_type?: string | null
          triggered_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "build_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "build_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      catalyst_evolution: {
        Row: {
          agent_id: string | null
          avg_response_time_ms: number | null
          collaboration_count: number | null
          collaboration_success_rate: number | null
          conversion_lift_avg: number | null
          created_at: string | null
          current_focus: string | null
          evolution_goals: Json | null
          evolution_stage: number | null
          experiments_run: number | null
          failed_actions: number | null
          id: string
          insights_generated: number | null
          last_evolution_at: string | null
          stage_name: string | null
          successful_actions: number | null
          successful_experiments: number | null
          total_actions: number | null
          updated_at: string | null
        }
        Insert: {
          agent_id?: string | null
          avg_response_time_ms?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          conversion_lift_avg?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          experiments_run?: number | null
          failed_actions?: number | null
          id?: string
          insights_generated?: number | null
          last_evolution_at?: string | null
          stage_name?: string | null
          successful_actions?: number | null
          successful_experiments?: number | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Update: {
          agent_id?: string | null
          avg_response_time_ms?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          conversion_lift_avg?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          experiments_run?: number | null
          failed_actions?: number | null
          id?: string
          insights_generated?: number | null
          last_evolution_at?: string | null
          stage_name?: string | null
          successful_actions?: number | null
          successful_experiments?: number | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          search_vector: unknown
          session_id: string
          web_citations: Json | null
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: string
          search_vector?: unknown
          session_id: string
          web_citations?: Json | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          search_vector?: unknown
          session_id?: string
          web_citations?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_sessions: {
        Row: {
          chat_mode: string | null
          created_at: string
          id: string
          is_admin_session: boolean | null
          is_pinned: boolean | null
          persona: string
          project_id: string | null
          session_type: string | null
          tags: string[] | null
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          chat_mode?: string | null
          created_at?: string
          id?: string
          is_admin_session?: boolean | null
          is_pinned?: boolean | null
          persona?: string
          project_id?: string | null
          session_type?: string | null
          tags?: string[] | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          chat_mode?: string | null
          created_at?: string
          id?: string
          is_admin_session?: boolean | null
          is_pinned?: boolean | null
          persona?: string
          project_id?: string | null
          session_type?: string | null
          tags?: string[] | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_sessions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_sessions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      cloud_usage: {
        Row: {
          bandwidth_bytes: number | null
          build_minutes: number | null
          created_at: string | null
          edge_function_calls: number | null
          id: string
          period_end: string
          period_start: string
          storage_bytes: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          bandwidth_bytes?: number | null
          build_minutes?: number | null
          created_at?: string | null
          edge_function_calls?: number | null
          id?: string
          period_end: string
          period_start: string
          storage_bytes?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          bandwidth_bytes?: number | null
          build_minutes?: number | null
          created_at?: string | null
          edge_function_calls?: number | null
          id?: string
          period_end?: string
          period_start?: string
          storage_bytes?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      cloudflare_usage_history: {
        Row: {
          estimated_cost_usd: number | null
          id: string
          images_delivered: number | null
          images_stored: number | null
          images_transforms: number | null
          period_end: string
          period_start: string
          r2_bandwidth_bytes: number | null
          r2_object_count: number | null
          r2_operations_read: number | null
          r2_operations_write: number | null
          r2_storage_bytes: number | null
          recorded_at: string | null
        }
        Insert: {
          estimated_cost_usd?: number | null
          id?: string
          images_delivered?: number | null
          images_stored?: number | null
          images_transforms?: number | null
          period_end: string
          period_start: string
          r2_bandwidth_bytes?: number | null
          r2_object_count?: number | null
          r2_operations_read?: number | null
          r2_operations_write?: number | null
          r2_storage_bytes?: number | null
          recorded_at?: string | null
        }
        Update: {
          estimated_cost_usd?: number | null
          id?: string
          images_delivered?: number | null
          images_stored?: number | null
          images_transforms?: number | null
          period_end?: string
          period_start?: string
          r2_bandwidth_bytes?: number | null
          r2_object_count?: number | null
          r2_operations_read?: number | null
          r2_operations_write?: number | null
          r2_storage_bytes?: number | null
          recorded_at?: string | null
        }
        Relationships: []
      }
      code_redemptions: {
        Row: {
          benefit_applied: Json
          code_id: string
          id: string
          redeemed_at: string | null
          user_id: string
          user_tier_after: string | null
          user_tier_before: string | null
        }
        Insert: {
          benefit_applied?: Json
          code_id: string
          id?: string
          redeemed_at?: string | null
          user_id: string
          user_tier_after?: string | null
          user_tier_before?: string | null
        }
        Update: {
          benefit_applied?: Json
          code_id?: string
          id?: string
          redeemed_at?: string | null
          user_id?: string
          user_tier_after?: string | null
          user_tier_before?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "code_redemptions_code_id_fkey"
            columns: ["code_id"]
            isOneToOne: false
            referencedRelation: "redemption_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      code_snippets: {
        Row: {
          category: string | null
          code: string
          created_at: string | null
          description: string | null
          id: string
          is_favorite: boolean | null
          is_public: boolean | null
          language: string
          last_used_at: string | null
          name: string
          shared_with: string[] | null
          tags: string[] | null
          updated_at: string | null
          usage_count: number | null
          user_id: string
        }
        Insert: {
          category?: string | null
          code: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_favorite?: boolean | null
          is_public?: boolean | null
          language?: string
          last_used_at?: string | null
          name: string
          shared_with?: string[] | null
          tags?: string[] | null
          updated_at?: string | null
          usage_count?: number | null
          user_id: string
        }
        Update: {
          category?: string | null
          code?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_favorite?: boolean | null
          is_public?: boolean | null
          language?: string
          last_used_at?: string | null
          name?: string
          shared_with?: string[] | null
          tags?: string[] | null
          updated_at?: string | null
          usage_count?: number | null
          user_id?: string
        }
        Relationships: []
      }
      combined_quality_reviews: {
        Row: {
          approval_status: string | null
          combined_recommendations: Json | null
          combined_score: number | null
          competitive_rank: string | null
          created_at: string | null
          eggburt_competitive_score: number | null
          eggburt_function_score: number | null
          eggburt_performance_score: number | null
          eggburt_recommendations: Json | null
          eggburt_review_id: string | null
          final_grade: string | null
          id: string
          jade_evaluation_id: string | null
          jade_grade: string | null
          jade_recommendations: Json | null
          jade_score: number | null
          launch_ready: boolean | null
          market_position: string | null
          project_id: string | null
          project_name: string | null
          project_url: string | null
          reviewed_by_eggburt_at: string | null
          reviewed_by_jade_at: string | null
          updated_at: string | null
        }
        Insert: {
          approval_status?: string | null
          combined_recommendations?: Json | null
          combined_score?: number | null
          competitive_rank?: string | null
          created_at?: string | null
          eggburt_competitive_score?: number | null
          eggburt_function_score?: number | null
          eggburt_performance_score?: number | null
          eggburt_recommendations?: Json | null
          eggburt_review_id?: string | null
          final_grade?: string | null
          id?: string
          jade_evaluation_id?: string | null
          jade_grade?: string | null
          jade_recommendations?: Json | null
          jade_score?: number | null
          launch_ready?: boolean | null
          market_position?: string | null
          project_id?: string | null
          project_name?: string | null
          project_url?: string | null
          reviewed_by_eggburt_at?: string | null
          reviewed_by_jade_at?: string | null
          updated_at?: string | null
        }
        Update: {
          approval_status?: string | null
          combined_recommendations?: Json | null
          combined_score?: number | null
          competitive_rank?: string | null
          created_at?: string | null
          eggburt_competitive_score?: number | null
          eggburt_function_score?: number | null
          eggburt_performance_score?: number | null
          eggburt_recommendations?: Json | null
          eggburt_review_id?: string | null
          final_grade?: string | null
          id?: string
          jade_evaluation_id?: string | null
          jade_grade?: string | null
          jade_recommendations?: Json | null
          jade_score?: number | null
          launch_ready?: boolean | null
          market_position?: string | null
          project_id?: string | null
          project_name?: string | null
          project_url?: string | null
          reviewed_by_eggburt_at?: string | null
          reviewed_by_jade_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      command_history: {
        Row: {
          affected_elements: Json | null
          after_state: Json | null
          ai_description: string | null
          before_state: Json | null
          change_type: string | null
          command: string
          command_type: string
          description: string | null
          executed_at: string | null
          id: string
          project_id: string | null
          user_id: string
        }
        Insert: {
          affected_elements?: Json | null
          after_state?: Json | null
          ai_description?: string | null
          before_state?: Json | null
          change_type?: string | null
          command: string
          command_type: string
          description?: string | null
          executed_at?: string | null
          id?: string
          project_id?: string | null
          user_id: string
        }
        Update: {
          affected_elements?: Json | null
          after_state?: Json | null
          ai_description?: string | null
          before_state?: Json | null
          change_type?: string | null
          command?: string
          command_type?: string
          description?: string | null
          executed_at?: string | null
          id?: string
          project_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "command_history_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "command_history_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      commander_evolution: {
        Row: {
          agent_id: string | null
          agent_utilization_balance: number | null
          avg_task_completion_time_ms: number | null
          conflicts_resolved: number | null
          created_at: string | null
          current_focus: string | null
          escalation_rate: number | null
          evolution_goals: Json | null
          evolution_stage: number | null
          failed_actions: number | null
          id: string
          last_evolution_at: string | null
          stage_name: string | null
          successful_actions: number | null
          tasks_decomposed: number | null
          tasks_synthesized: number | null
          total_actions: number | null
          updated_at: string | null
        }
        Insert: {
          agent_id?: string | null
          agent_utilization_balance?: number | null
          avg_task_completion_time_ms?: number | null
          conflicts_resolved?: number | null
          created_at?: string | null
          current_focus?: string | null
          escalation_rate?: number | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          last_evolution_at?: string | null
          stage_name?: string | null
          successful_actions?: number | null
          tasks_decomposed?: number | null
          tasks_synthesized?: number | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Update: {
          agent_id?: string | null
          agent_utilization_balance?: number | null
          avg_task_completion_time_ms?: number | null
          conflicts_resolved?: number | null
          created_at?: string | null
          current_focus?: string | null
          escalation_rate?: number | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          last_evolution_at?: string | null
          stage_name?: string | null
          successful_actions?: number | null
          tasks_decomposed?: number | null
          tasks_synthesized?: number | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      commander_tasks: {
        Row: {
          assigned_agents: string[] | null
          completed_at: string | null
          confidence_score: number | null
          created_at: string | null
          escalated_to_human: boolean | null
          escalation_reason: string | null
          final_response: string | null
          id: string
          original_request: string | null
          priority: number | null
          results: Json | null
          started_at: string | null
          status: string | null
          subtasks: Json | null
          task_type: string
          updated_at: string | null
        }
        Insert: {
          assigned_agents?: string[] | null
          completed_at?: string | null
          confidence_score?: number | null
          created_at?: string | null
          escalated_to_human?: boolean | null
          escalation_reason?: string | null
          final_response?: string | null
          id?: string
          original_request?: string | null
          priority?: number | null
          results?: Json | null
          started_at?: string | null
          status?: string | null
          subtasks?: Json | null
          task_type: string
          updated_at?: string | null
        }
        Update: {
          assigned_agents?: string[] | null
          completed_at?: string | null
          confidence_score?: number | null
          created_at?: string | null
          escalated_to_human?: boolean | null
          escalation_reason?: string | null
          final_response?: string | null
          id?: string
          original_request?: string | null
          priority?: number | null
          results?: Json | null
          started_at?: string | null
          status?: string | null
          subtasks?: Json | null
          task_type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      community_comments: {
        Row: {
          author_id: string
          content: string
          created_at: string | null
          id: string
          is_solution: boolean | null
          parent_id: string | null
          post_id: string | null
          updated_at: string | null
          upvotes: number | null
        }
        Insert: {
          author_id: string
          content: string
          created_at?: string | null
          id?: string
          is_solution?: boolean | null
          parent_id?: string | null
          post_id?: string | null
          updated_at?: string | null
          upvotes?: number | null
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string | null
          id?: string
          is_solution?: boolean | null
          parent_id?: string | null
          post_id?: string | null
          updated_at?: string | null
          upvotes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "community_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "community_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_follows: {
        Row: {
          created_at: string | null
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string | null
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string | null
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: []
      }
      community_posts: {
        Row: {
          author_id: string
          comment_count: number | null
          content: string
          created_at: string | null
          id: string
          is_pinned: boolean | null
          is_solved: boolean | null
          project_id: string | null
          tags: string[] | null
          thumbnail_url: string | null
          title: string
          type: string
          updated_at: string | null
          upvotes: number | null
          view_count: number | null
        }
        Insert: {
          author_id: string
          comment_count?: number | null
          content: string
          created_at?: string | null
          id?: string
          is_pinned?: boolean | null
          is_solved?: boolean | null
          project_id?: string | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title: string
          type?: string
          updated_at?: string | null
          upvotes?: number | null
          view_count?: number | null
        }
        Update: {
          author_id?: string
          comment_count?: number | null
          content?: string
          created_at?: string | null
          id?: string
          is_pinned?: boolean | null
          is_solved?: boolean | null
          project_id?: string | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title?: string
          type?: string
          updated_at?: string | null
          upvotes?: number | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "community_posts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_posts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      community_upvotes: {
        Row: {
          comment_id: string | null
          created_at: string | null
          id: string
          post_id: string | null
          user_id: string
        }
        Insert: {
          comment_id?: string | null
          created_at?: string | null
          id?: string
          post_id?: string | null
          user_id: string
        }
        Update: {
          comment_id?: string | null
          created_at?: string | null
          id?: string
          post_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_upvotes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "community_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_upvotes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      component_library: {
        Row: {
          best_use_cases: string[] | null
          category: string
          common_modifications: Json | null
          created_at: string | null
          css_template: string | null
          description: string | null
          html_template: string
          id: string
          is_featured: boolean | null
          js_template: string | null
          name: string
          pairs_well_with: string[] | null
          preview_image: string | null
          success_metrics: Json | null
          tags: string[] | null
          usage_count: number | null
        }
        Insert: {
          best_use_cases?: string[] | null
          category: string
          common_modifications?: Json | null
          created_at?: string | null
          css_template?: string | null
          description?: string | null
          html_template: string
          id?: string
          is_featured?: boolean | null
          js_template?: string | null
          name: string
          pairs_well_with?: string[] | null
          preview_image?: string | null
          success_metrics?: Json | null
          tags?: string[] | null
          usage_count?: number | null
        }
        Update: {
          best_use_cases?: string[] | null
          category?: string
          common_modifications?: Json | null
          created_at?: string | null
          css_template?: string | null
          description?: string | null
          html_template?: string
          id?: string
          is_featured?: boolean | null
          js_template?: string | null
          name?: string
          pairs_well_with?: string[] | null
          preview_image?: string | null
          success_metrics?: Json | null
          tags?: string[] | null
          usage_count?: number | null
        }
        Relationships: []
      }
      control_room_changes: {
        Row: {
          admin_id: string
          after_content: string | null
          before_content: string | null
          change_type: string
          component_id: string | null
          component_path: string
          created_at: string
          deployed_at: string | null
          error_message: string | null
          grok_prompt: string | null
          grok_reasoning: string | null
          id: string
          rolled_back_at: string | null
          status: string
          validation_results: Json | null
        }
        Insert: {
          admin_id: string
          after_content?: string | null
          before_content?: string | null
          change_type: string
          component_id?: string | null
          component_path: string
          created_at?: string
          deployed_at?: string | null
          error_message?: string | null
          grok_prompt?: string | null
          grok_reasoning?: string | null
          id?: string
          rolled_back_at?: string | null
          status?: string
          validation_results?: Json | null
        }
        Update: {
          admin_id?: string
          after_content?: string | null
          before_content?: string | null
          change_type?: string
          component_id?: string | null
          component_path?: string
          created_at?: string
          deployed_at?: string | null
          error_message?: string | null
          grok_prompt?: string | null
          grok_reasoning?: string | null
          id?: string
          rolled_back_at?: string | null
          status?: string
          validation_results?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "control_room_changes_component_id_fkey"
            columns: ["component_id"]
            isOneToOne: false
            referencedRelation: "site_components"
            referencedColumns: ["id"]
          },
        ]
      }
      creative_preferences: {
        Row: {
          action: string
          asset_type: string
          created_at: string
          feedback: string | null
          generation_id: string | null
          id: string
          project_id: string | null
          prompt: string | null
          style_signals: Json | null
          user_id: string
        }
        Insert: {
          action: string
          asset_type: string
          created_at?: string
          feedback?: string | null
          generation_id?: string | null
          id?: string
          project_id?: string | null
          prompt?: string | null
          style_signals?: Json | null
          user_id: string
        }
        Update: {
          action?: string
          asset_type?: string
          created_at?: string
          feedback?: string | null
          generation_id?: string | null
          id?: string
          project_id?: string | null
          prompt?: string | null
          style_signals?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      creator_earnings: {
        Row: {
          amount_cents: number
          created_at: string | null
          creator_id: string
          id: string
          paid_at: string | null
          platform_fee_cents: number
          purchase_id: string
          status: string | null
          template_id: string
        }
        Insert: {
          amount_cents: number
          created_at?: string | null
          creator_id: string
          id?: string
          paid_at?: string | null
          platform_fee_cents: number
          purchase_id: string
          status?: string | null
          template_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string | null
          creator_id?: string
          id?: string
          paid_at?: string | null
          platform_fee_cents?: number
          purchase_id?: string
          status?: string | null
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_earnings_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "template_purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_earnings_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_earnings_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings_public"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_packs: {
        Row: {
          created_at: string
          credits: number
          id: string
          is_active: boolean | null
          name: string
          price_cents: number
          stripe_price_id: string | null
        }
        Insert: {
          created_at?: string
          credits: number
          id?: string
          is_active?: boolean | null
          name: string
          price_cents: number
          stripe_price_id?: string | null
        }
        Update: {
          created_at?: string
          credits?: number
          id?: string
          is_active?: boolean | null
          name?: string
          price_cents?: number
          stripe_price_id?: string | null
        }
        Relationships: []
      }
      credit_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          metadata: Json | null
          type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_challenges: {
        Row: {
          challenge_date: string
          challenge_description: string | null
          challenge_id: string
          challenge_name: string
          completed: boolean | null
          completed_at: string | null
          created_at: string
          id: string
          user_id: string
          xp_reward: number | null
        }
        Insert: {
          challenge_date?: string
          challenge_description?: string | null
          challenge_id: string
          challenge_name: string
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string
          id?: string
          user_id: string
          xp_reward?: number | null
        }
        Update: {
          challenge_date?: string
          challenge_description?: string | null
          challenge_id?: string
          challenge_name?: string
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string
          id?: string
          user_id?: string
          xp_reward?: number | null
        }
        Relationships: []
      }
      design_trend_library: {
        Row: {
          adoption_rate: number | null
          created_at: string
          css_patterns: Json | null
          discovered_at: string
          discovery_count: number | null
          example_screenshot: string | null
          extracted_patterns: Json | null
          id: string
          is_active: boolean | null
          last_verified_at: string | null
          popularity_score: number | null
          source_name: string
          source_url: string | null
          trend_category: string
          trend_description: string | null
          trend_name: string
          updated_at: string
        }
        Insert: {
          adoption_rate?: number | null
          created_at?: string
          css_patterns?: Json | null
          discovered_at?: string
          discovery_count?: number | null
          example_screenshot?: string | null
          extracted_patterns?: Json | null
          id?: string
          is_active?: boolean | null
          last_verified_at?: string | null
          popularity_score?: number | null
          source_name: string
          source_url?: string | null
          trend_category: string
          trend_description?: string | null
          trend_name: string
          updated_at?: string
        }
        Update: {
          adoption_rate?: number | null
          created_at?: string
          css_patterns?: Json | null
          discovered_at?: string
          discovery_count?: number | null
          example_screenshot?: string | null
          extracted_patterns?: Json | null
          id?: string
          is_active?: boolean | null
          last_verified_at?: string | null
          popularity_score?: number | null
          source_name?: string
          source_url?: string | null
          trend_category?: string
          trend_description?: string | null
          trend_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      device_messages: {
        Row: {
          created_at: string | null
          from_session_id: string
          id: string
          message_type: string
          payload: Json | null
          read_at: string | null
          to_session_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          from_session_id: string
          id?: string
          message_type: string
          payload?: Json | null
          read_at?: string | null
          to_session_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          from_session_id?: string
          id?: string
          message_type?: string
          payload?: Json | null
          read_at?: string | null
          to_session_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      echo_evolution: {
        Row: {
          agent_id: string | null
          avg_response_time_ms: number | null
          churn_prevented: number | null
          collaboration_count: number | null
          collaboration_success_rate: number | null
          created_at: string | null
          current_focus: string | null
          evolution_goals: Json | null
          evolution_stage: number | null
          failed_actions: number | null
          id: string
          interventions_triggered: number | null
          last_evolution_at: string | null
          prediction_accuracy: number | null
          stage_name: string | null
          successful_actions: number | null
          total_actions: number | null
          updated_at: string | null
          users_monitored: number | null
        }
        Insert: {
          agent_id?: string | null
          avg_response_time_ms?: number | null
          churn_prevented?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          interventions_triggered?: number | null
          last_evolution_at?: string | null
          prediction_accuracy?: number | null
          stage_name?: string | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
          users_monitored?: number | null
        }
        Update: {
          agent_id?: string | null
          avg_response_time_ms?: number | null
          churn_prevented?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          interventions_triggered?: number | null
          last_evolution_at?: string | null
          prediction_accuracy?: number | null
          stage_name?: string | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
          users_monitored?: number | null
        }
        Relationships: []
      }
      edge_function_logs: {
        Row: {
          created_at: string | null
          execution_time_ms: number | null
          function_name: string
          id: string
          status_code: number | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          execution_time_ms?: number | null
          function_name: string
          id?: string
          status_code?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          execution_time_ms?: number | null
          function_name?: string
          id?: string
          status_code?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      eggburt_agent_reviews: {
        Row: {
          accuracy_score: number | null
          bug_discovery_score: number | null
          cohort_rank: number | null
          collaboration_score: number | null
          coverage_score: number | null
          created_at: string | null
          efficiency_score: number | null
          eggburt_commentary: string | null
          id: string
          improvements: Json | null
          learning_score: number | null
          overall_score: number | null
          recommendations: string | null
          review_period_end: string | null
          review_period_start: string | null
          review_type: string | null
          reviewed_agent_id: string
          reviewed_agent_name: string | null
          strengths: Json | null
        }
        Insert: {
          accuracy_score?: number | null
          bug_discovery_score?: number | null
          cohort_rank?: number | null
          collaboration_score?: number | null
          coverage_score?: number | null
          created_at?: string | null
          efficiency_score?: number | null
          eggburt_commentary?: string | null
          id?: string
          improvements?: Json | null
          learning_score?: number | null
          overall_score?: number | null
          recommendations?: string | null
          review_period_end?: string | null
          review_period_start?: string | null
          review_type?: string | null
          reviewed_agent_id: string
          reviewed_agent_name?: string | null
          strengths?: Json | null
        }
        Update: {
          accuracy_score?: number | null
          bug_discovery_score?: number | null
          cohort_rank?: number | null
          collaboration_score?: number | null
          coverage_score?: number | null
          created_at?: string | null
          efficiency_score?: number | null
          eggburt_commentary?: string | null
          id?: string
          improvements?: Json | null
          learning_score?: number | null
          overall_score?: number | null
          recommendations?: string | null
          review_period_end?: string | null
          review_period_start?: string | null
          review_type?: string | null
          reviewed_agent_id?: string
          reviewed_agent_name?: string | null
          strengths?: Json | null
        }
        Relationships: []
      }
      eggburt_competitive_benchmarks: {
        Row: {
          analysis_count: number | null
          competitor_name: string
          competitor_url: string
          created_at: string | null
          excellence_patterns: Json | null
          feature_score: number | null
          id: string
          industry: string | null
          is_active: boolean | null
          key_takeaways: string | null
          last_analyzed_at: string | null
          our_comparison: Json | null
          overall_benchmark_score: number | null
          performance_score: number | null
          strengths: Json | null
          updated_at: string | null
          ux_score: number | null
          visual_score: number | null
          weaknesses: Json | null
        }
        Insert: {
          analysis_count?: number | null
          competitor_name: string
          competitor_url: string
          created_at?: string | null
          excellence_patterns?: Json | null
          feature_score?: number | null
          id?: string
          industry?: string | null
          is_active?: boolean | null
          key_takeaways?: string | null
          last_analyzed_at?: string | null
          our_comparison?: Json | null
          overall_benchmark_score?: number | null
          performance_score?: number | null
          strengths?: Json | null
          updated_at?: string | null
          ux_score?: number | null
          visual_score?: number | null
          weaknesses?: Json | null
        }
        Update: {
          analysis_count?: number | null
          competitor_name?: string
          competitor_url?: string
          created_at?: string | null
          excellence_patterns?: Json | null
          feature_score?: number | null
          id?: string
          industry?: string | null
          is_active?: boolean | null
          key_takeaways?: string | null
          last_analyzed_at?: string | null
          our_comparison?: Json | null
          overall_benchmark_score?: number | null
          performance_score?: number | null
          strengths?: Json | null
          updated_at?: string | null
          ux_score?: number | null
          visual_score?: number | null
          weaknesses?: Json | null
        }
        Relationships: []
      }
      eggburt_evolution: {
        Row: {
          accuracy_score: number | null
          agent_id: string
          agents_evaluated: number | null
          competitors_analyzed: number | null
          created_at: string | null
          current_focus: string | null
          evolution_goals: Json | null
          evolution_stage: number | null
          id: string
          last_evolution_at: string | null
          mentored_agents: number | null
          reviews_completed: number | null
          stage_name: string | null
          standards_set: number | null
          updated_at: string | null
        }
        Insert: {
          accuracy_score?: number | null
          agent_id?: string
          agents_evaluated?: number | null
          competitors_analyzed?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          id?: string
          last_evolution_at?: string | null
          mentored_agents?: number | null
          reviews_completed?: number | null
          stage_name?: string | null
          standards_set?: number | null
          updated_at?: string | null
        }
        Update: {
          accuracy_score?: number | null
          agent_id?: string
          agents_evaluated?: number | null
          competitors_analyzed?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          id?: string
          last_evolution_at?: string | null
          mentored_agents?: number | null
          reviews_completed?: number | null
          stage_name?: string | null
          standards_set?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      eggburt_quality_standards: {
        Row: {
          based_on_competitors: Json | null
          created_at: string | null
          description: string | null
          elite_score: number | null
          evaluation_criteria: Json | null
          id: string
          is_active: boolean | null
          last_updated: string | null
          minimum_score: number | null
          priority: number | null
          standard_category: string
          standard_name: string
          target_score: number | null
        }
        Insert: {
          based_on_competitors?: Json | null
          created_at?: string | null
          description?: string | null
          elite_score?: number | null
          evaluation_criteria?: Json | null
          id?: string
          is_active?: boolean | null
          last_updated?: string | null
          minimum_score?: number | null
          priority?: number | null
          standard_category: string
          standard_name: string
          target_score?: number | null
        }
        Update: {
          based_on_competitors?: Json | null
          created_at?: string | null
          description?: string | null
          elite_score?: number | null
          evaluation_criteria?: Json | null
          id?: string
          is_active?: boolean | null
          last_updated?: string | null
          minimum_score?: number | null
          priority?: number | null
          standard_category?: string
          standard_name?: string
          target_score?: number | null
        }
        Relationships: []
      }
      generated_media: {
        Row: {
          brand_profile_id: string | null
          created_at: string
          credits_used: number
          duration_seconds: number | null
          file_size_bytes: number | null
          id: string
          is_favorite: boolean | null
          metadata: Json | null
          project_id: string | null
          prompt: string
          style: string | null
          thumbnail_url: string | null
          type: string
          url: string
          user_id: string | null
        }
        Insert: {
          brand_profile_id?: string | null
          created_at?: string
          credits_used?: number
          duration_seconds?: number | null
          file_size_bytes?: number | null
          id?: string
          is_favorite?: boolean | null
          metadata?: Json | null
          project_id?: string | null
          prompt: string
          style?: string | null
          thumbnail_url?: string | null
          type: string
          url: string
          user_id?: string | null
        }
        Update: {
          brand_profile_id?: string | null
          created_at?: string
          credits_used?: number
          duration_seconds?: number | null
          file_size_bytes?: number | null
          id?: string
          is_favorite?: boolean | null
          metadata?: Json | null
          project_id?: string | null
          prompt?: string
          style?: string | null
          thumbnail_url?: string | null
          type?: string
          url?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "generated_media_brand_profile_id_fkey"
            columns: ["brand_profile_id"]
            isOneToOne: false
            referencedRelation: "brand_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      github_connections: {
        Row: {
          auto_sync: boolean | null
          branch: string | null
          created_at: string | null
          id: string
          last_commit_sha: string | null
          last_sync_at: string | null
          project_id: string
          repo_name: string
          repo_owner: string
          sync_status: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          auto_sync?: boolean | null
          branch?: string | null
          created_at?: string | null
          id?: string
          last_commit_sha?: string | null
          last_sync_at?: string | null
          project_id: string
          repo_name: string
          repo_owner: string
          sync_status?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          auto_sync?: boolean | null
          branch?: string | null
          created_at?: string | null
          id?: string
          last_commit_sha?: string | null
          last_sync_at?: string | null
          project_id?: string
          repo_name?: string
          repo_owner?: string
          sync_status?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "github_connections_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "github_connections_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      godmode_audit: {
        Row: {
          actions_taken: Json | null
          activated_at: string
          created_at: string
          deactivated_at: string | null
          ethics_flags: Json | null
          id: string
          ip_address: string | null
          reason: string | null
          session_id: string | null
          user_id: string
        }
        Insert: {
          actions_taken?: Json | null
          activated_at?: string
          created_at?: string
          deactivated_at?: string | null
          ethics_flags?: Json | null
          id?: string
          ip_address?: string | null
          reason?: string | null
          session_id?: string | null
          user_id: string
        }
        Update: {
          actions_taken?: Json | null
          activated_at?: string
          created_at?: string
          deactivated_at?: string | null
          ethics_flags?: Json | null
          id?: string
          ip_address?: string | null
          reason?: string | null
          session_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "godmode_audit_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      grok_changelog_awareness: {
        Row: {
          affects_from_date: string | null
          breaking_changes: string[] | null
          deprecations: string[] | null
          discovered_at: string | null
          framework: string
          id: string
          migration_patterns: Json | null
          new_features: string[] | null
          version: string
        }
        Insert: {
          affects_from_date?: string | null
          breaking_changes?: string[] | null
          deprecations?: string[] | null
          discovered_at?: string | null
          framework: string
          id?: string
          migration_patterns?: Json | null
          new_features?: string[] | null
          version: string
        }
        Update: {
          affects_from_date?: string | null
          breaking_changes?: string[] | null
          deprecations?: string[] | null
          discovered_at?: string | null
          framework?: string
          id?: string
          migration_patterns?: Json | null
          new_features?: string[] | null
          version?: string
        }
        Relationships: []
      }
      grok_claims: {
        Row: {
          claim_text: string
          claim_type: string
          created_at: string
          id: string
          message_id: string | null
          session_id: string | null
          verification_source: string | null
          verification_status: string | null
        }
        Insert: {
          claim_text: string
          claim_type: string
          created_at?: string
          id?: string
          message_id?: string | null
          session_id?: string | null
          verification_source?: string | null
          verification_status?: string | null
        }
        Update: {
          claim_text?: string
          claim_type?: string
          created_at?: string
          id?: string
          message_id?: string | null
          session_id?: string | null
          verification_source?: string | null
          verification_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grok_claims_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      grok_commands: {
        Row: {
          category: string
          command: string
          created_at: string | null
          description: string
          handler_config: Json | null
          handler_type: string | null
          id: string
          is_admin_only: boolean | null
          is_enabled: boolean | null
          updated_at: string | null
          usage_count: number | null
          usage_example: string | null
        }
        Insert: {
          category?: string
          command: string
          created_at?: string | null
          description: string
          handler_config?: Json | null
          handler_type?: string | null
          id?: string
          is_admin_only?: boolean | null
          is_enabled?: boolean | null
          updated_at?: string | null
          usage_count?: number | null
          usage_example?: string | null
        }
        Update: {
          category?: string
          command?: string
          created_at?: string | null
          description?: string
          handler_config?: Json | null
          handler_type?: string | null
          id?: string
          is_admin_only?: boolean | null
          is_enabled?: boolean | null
          updated_at?: string | null
          usage_count?: number | null
          usage_example?: string | null
        }
        Relationships: []
      }
      grok_daily_insights: {
        Row: {
          common_issues: Json | null
          created_at: string | null
          id: string
          insight_date: string | null
          patterns_deprecated: number | null
          patterns_discovered: number | null
          patterns_promoted: number | null
          top_patterns: Json | null
          total_interactions: number | null
          trending_categories: Json | null
        }
        Insert: {
          common_issues?: Json | null
          created_at?: string | null
          id?: string
          insight_date?: string | null
          patterns_deprecated?: number | null
          patterns_discovered?: number | null
          patterns_promoted?: number | null
          top_patterns?: Json | null
          total_interactions?: number | null
          trending_categories?: Json | null
        }
        Update: {
          common_issues?: Json | null
          created_at?: string | null
          id?: string
          insight_date?: string | null
          patterns_deprecated?: number | null
          patterns_discovered?: number | null
          patterns_promoted?: number | null
          top_patterns?: Json | null
          total_interactions?: number | null
          trending_categories?: Json | null
        }
        Relationships: []
      }
      grok_ethics_config: {
        Row: {
          config_key: string
          config_value: Json
          description: string | null
          id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          config_key: string
          config_value: Json
          description?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          config_key?: string
          config_value?: Json
          description?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      grok_ethics_scores: {
        Row: {
          claims_made: number | null
          claims_verified: number | null
          created_at: string
          flags: Json | null
          honesty_score: number | null
          id: string
          is_godmode: boolean | null
          message_id: string | null
          persona: string | null
          risks_disclosed: number | null
          risks_present: number | null
          session_id: string | null
          user_id: string
        }
        Insert: {
          claims_made?: number | null
          claims_verified?: number | null
          created_at?: string
          flags?: Json | null
          honesty_score?: number | null
          id?: string
          is_godmode?: boolean | null
          message_id?: string | null
          persona?: string | null
          risks_disclosed?: number | null
          risks_present?: number | null
          session_id?: string | null
          user_id: string
        }
        Update: {
          claims_made?: number | null
          claims_verified?: number | null
          created_at?: string
          flags?: Json | null
          honesty_score?: number | null
          id?: string
          is_godmode?: boolean | null
          message_id?: string | null
          persona?: string | null
          risks_disclosed?: number | null
          risks_present?: number | null
          session_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "grok_ethics_scores_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      grok_evolution_log: {
        Row: {
          after_state: Json | null
          before_state: Json | null
          created_at: string | null
          evolution_type: string
          id: string
          interaction_count_at_evolution: number | null
          patterns_deprecated: number | null
          patterns_promoted: number | null
          success_metrics: Json | null
          trigger: string
          version_tag: string | null
          web_trends_integrated: number | null
        }
        Insert: {
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string | null
          evolution_type: string
          id?: string
          interaction_count_at_evolution?: number | null
          patterns_deprecated?: number | null
          patterns_promoted?: number | null
          success_metrics?: Json | null
          trigger?: string
          version_tag?: string | null
          web_trends_integrated?: number | null
        }
        Update: {
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string | null
          evolution_type?: string
          id?: string
          interaction_count_at_evolution?: number | null
          patterns_deprecated?: number | null
          patterns_promoted?: number | null
          success_metrics?: Json | null
          trigger?: string
          version_tag?: string | null
          web_trends_integrated?: number | null
        }
        Relationships: []
      }
      grok_interaction_outcomes: {
        Row: {
          adjustment_notes: string | null
          assumptions_made: Json | null
          build_readiness: number | null
          clarity_score: number | null
          confidence_score: number | null
          created_at: string | null
          detected_intent: string
          grok_action: string
          id: string
          modifications_requested: Json | null
          option_selected: number | null
          options_presented: number | null
          rounds_to_acceptance: number | null
          session_id: string | null
          user_id: string
          user_response: string | null
          was_prediction_correct: boolean | null
        }
        Insert: {
          adjustment_notes?: string | null
          assumptions_made?: Json | null
          build_readiness?: number | null
          clarity_score?: number | null
          confidence_score?: number | null
          created_at?: string | null
          detected_intent: string
          grok_action: string
          id?: string
          modifications_requested?: Json | null
          option_selected?: number | null
          options_presented?: number | null
          rounds_to_acceptance?: number | null
          session_id?: string | null
          user_id: string
          user_response?: string | null
          was_prediction_correct?: boolean | null
        }
        Update: {
          adjustment_notes?: string | null
          assumptions_made?: Json | null
          build_readiness?: number | null
          clarity_score?: number | null
          confidence_score?: number | null
          created_at?: string | null
          detected_intent?: string
          grok_action?: string
          id?: string
          modifications_requested?: Json | null
          option_selected?: number | null
          options_presented?: number | null
          rounds_to_acceptance?: number | null
          session_id?: string | null
          user_id?: string
          user_response?: string | null
          was_prediction_correct?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "grok_interaction_outcomes_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      grok_learning_signals: {
        Row: {
          created_at: string | null
          id: string
          iterations_needed: number | null
          learning_weight: number | null
          modification_type: string | null
          outcome_positive: boolean | null
          pattern_category: string | null
          pattern_fingerprint: string | null
          pattern_tags: string[] | null
          prompt_category: string | null
          prompt_complexity: string | null
          signal_type: string
          source_project_id: string | null
          source_user_id: string | null
          time_to_satisfaction: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          iterations_needed?: number | null
          learning_weight?: number | null
          modification_type?: string | null
          outcome_positive?: boolean | null
          pattern_category?: string | null
          pattern_fingerprint?: string | null
          pattern_tags?: string[] | null
          prompt_category?: string | null
          prompt_complexity?: string | null
          signal_type: string
          source_project_id?: string | null
          source_user_id?: string | null
          time_to_satisfaction?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          iterations_needed?: number | null
          learning_weight?: number | null
          modification_type?: string | null
          outcome_positive?: boolean | null
          pattern_category?: string | null
          pattern_fingerprint?: string | null
          pattern_tags?: string[] | null
          prompt_category?: string | null
          prompt_complexity?: string | null
          signal_type?: string
          source_project_id?: string | null
          source_user_id?: string | null
          time_to_satisfaction?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "grok_learning_signals_source_project_id_fkey"
            columns: ["source_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grok_learning_signals_source_project_id_fkey"
            columns: ["source_project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      grok_memory: {
        Row: {
          accessed_count: number | null
          category: string
          created_at: string | null
          id: string
          importance: number | null
          is_active: boolean | null
          key: string
          last_accessed_at: string | null
          source: string | null
          updated_at: string | null
          value: Json
          version: number | null
        }
        Insert: {
          accessed_count?: number | null
          category?: string
          created_at?: string | null
          id?: string
          importance?: number | null
          is_active?: boolean | null
          key: string
          last_accessed_at?: string | null
          source?: string | null
          updated_at?: string | null
          value: Json
          version?: number | null
        }
        Update: {
          accessed_count?: number | null
          category?: string
          created_at?: string | null
          id?: string
          importance?: number | null
          is_active?: boolean | null
          key?: string
          last_accessed_at?: string | null
          source?: string | null
          updated_at?: string | null
          value?: Json
          version?: number | null
        }
        Relationships: []
      }
      grok_memory_entries: {
        Row: {
          content: string
          created_at: string | null
          entry_type: Database["public"]["Enums"]["memory_entry_type"]
          id: string
          importance: number | null
          metadata: Json | null
          project_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          entry_type: Database["public"]["Enums"]["memory_entry_type"]
          id?: string
          importance?: number | null
          metadata?: Json | null
          project_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          entry_type?: Database["public"]["Enums"]["memory_entry_type"]
          id?: string
          importance?: number | null
          metadata?: Json | null
          project_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "grok_memory_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grok_memory_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      grok_memory_injections: {
        Row: {
          admin_id: string
          approval_status: string | null
          approved_at: string | null
          approved_by: string | null
          created_at: string
          id: string
          importance: number | null
          memory_key: string
          memory_value: Json
          rejection_reason: string | null
          source: string
        }
        Insert: {
          admin_id: string
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          importance?: number | null
          memory_key: string
          memory_value: Json
          rejection_reason?: string | null
          source: string
        }
        Update: {
          admin_id?: string
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          importance?: number | null
          memory_key?: string
          memory_value?: Json
          rejection_reason?: string | null
          source?: string
        }
        Relationships: []
      }
      grok_milestones: {
        Row: {
          achieved_at: string | null
          celebrated: boolean | null
          celebration_type: string | null
          id: string
          metadata: Json | null
          milestone_description: string | null
          milestone_name: string
          milestone_type: string
          user_id: string | null
        }
        Insert: {
          achieved_at?: string | null
          celebrated?: boolean | null
          celebration_type?: string | null
          id?: string
          metadata?: Json | null
          milestone_description?: string | null
          milestone_name: string
          milestone_type: string
          user_id?: string | null
        }
        Update: {
          achieved_at?: string | null
          celebrated?: boolean | null
          celebration_type?: string | null
          id?: string
          metadata?: Json | null
          milestone_description?: string | null
          milestone_name?: string
          milestone_type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      grok_observations: {
        Row: {
          acknowledged: boolean | null
          context: Json | null
          created_at: string | null
          description: string | null
          id: string
          observation_type: string
          priority: number | null
          surfaced: boolean | null
          surfaced_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          acknowledged?: boolean | null
          context?: Json | null
          created_at?: string | null
          description?: string | null
          id?: string
          observation_type: string
          priority?: number | null
          surfaced?: boolean | null
          surfaced_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          acknowledged?: boolean | null
          context?: Json | null
          created_at?: string | null
          description?: string | null
          id?: string
          observation_type?: string
          priority?: number | null
          surfaced?: boolean | null
          surfaced_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      grok_pattern_success: {
        Row: {
          acceptance_count: number | null
          avg_iterations: number | null
          first_seen_at: string | null
          id: string
          is_deprecated: boolean | null
          is_promoted: boolean | null
          last_used_at: string | null
          min_uses_for_promotion: number | null
          modification_count: number | null
          pattern_category: string
          pattern_code_template: string | null
          pattern_fingerprint: string
          pattern_name: string | null
          rejection_count: number | null
          success_rate: number | null
          total_uses: number | null
          updated_at: string | null
        }
        Insert: {
          acceptance_count?: number | null
          avg_iterations?: number | null
          first_seen_at?: string | null
          id?: string
          is_deprecated?: boolean | null
          is_promoted?: boolean | null
          last_used_at?: string | null
          min_uses_for_promotion?: number | null
          modification_count?: number | null
          pattern_category: string
          pattern_code_template?: string | null
          pattern_fingerprint: string
          pattern_name?: string | null
          rejection_count?: number | null
          success_rate?: number | null
          total_uses?: number | null
          updated_at?: string | null
        }
        Update: {
          acceptance_count?: number | null
          avg_iterations?: number | null
          first_seen_at?: string | null
          id?: string
          is_deprecated?: boolean | null
          is_promoted?: boolean | null
          last_used_at?: string | null
          min_uses_for_promotion?: number | null
          modification_count?: number | null
          pattern_category?: string
          pattern_code_template?: string | null
          pattern_fingerprint?: string
          pattern_name?: string | null
          rejection_count?: number | null
          success_rate?: number | null
          total_uses?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      grok_presence_state: {
        Row: {
          completed_tasks: Json | null
          conversation_mood: string | null
          created_at: string | null
          current_room: string | null
          greeting_style: string | null
          id: string
          last_conversation_topic: string | null
          last_seen_at: string | null
          nickname: string | null
          pending_observations: Json | null
          session_duration_minutes: number | null
          unresolved_issues: Json | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          completed_tasks?: Json | null
          conversation_mood?: string | null
          created_at?: string | null
          current_room?: string | null
          greeting_style?: string | null
          id?: string
          last_conversation_topic?: string | null
          last_seen_at?: string | null
          nickname?: string | null
          pending_observations?: Json | null
          session_duration_minutes?: number | null
          unresolved_issues?: Json | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completed_tasks?: Json | null
          conversation_mood?: string | null
          created_at?: string | null
          current_room?: string | null
          greeting_style?: string | null
          id?: string
          last_conversation_topic?: string | null
          last_seen_at?: string | null
          nickname?: string | null
          pending_observations?: Json | null
          session_duration_minutes?: number | null
          unresolved_issues?: Json | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      grok_project_context: {
        Row: {
          active_file: string | null
          component_map: Json | null
          created_at: string | null
          dependency_graph: Json | null
          design_system_summary: string | null
          established_patterns: string[] | null
          file_structure: Json | null
          id: string
          known_issues: string[] | null
          last_analyzed_at: string | null
          project_id: string | null
          recent_changes: Json | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          active_file?: string | null
          component_map?: Json | null
          created_at?: string | null
          dependency_graph?: Json | null
          design_system_summary?: string | null
          established_patterns?: string[] | null
          file_structure?: Json | null
          id?: string
          known_issues?: string[] | null
          last_analyzed_at?: string | null
          project_id?: string | null
          recent_changes?: Json | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          active_file?: string | null
          component_map?: Json | null
          created_at?: string | null
          dependency_graph?: Json | null
          design_system_summary?: string | null
          established_patterns?: string[] | null
          file_structure?: Json | null
          id?: string
          known_issues?: string[] | null
          last_analyzed_at?: string | null
          project_id?: string | null
          recent_changes?: Json | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grok_project_context_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grok_project_context_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      grok_project_memory: {
        Row: {
          blockers: string[] | null
          communication_notes: string | null
          component_inventory: Json | null
          conversation_summary: string | null
          created_at: string | null
          current_phase: string | null
          established_styles: Json | null
          feedback_patterns: Json | null
          id: string
          key_decisions: Json | null
          last_summarized_at: string | null
          milestones: Json | null
          next_steps: string[] | null
          project_id: string
          project_vision: string | null
          rejected_approaches: Json | null
          total_message_count: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          blockers?: string[] | null
          communication_notes?: string | null
          component_inventory?: Json | null
          conversation_summary?: string | null
          created_at?: string | null
          current_phase?: string | null
          established_styles?: Json | null
          feedback_patterns?: Json | null
          id?: string
          key_decisions?: Json | null
          last_summarized_at?: string | null
          milestones?: Json | null
          next_steps?: string[] | null
          project_id: string
          project_vision?: string | null
          rejected_approaches?: Json | null
          total_message_count?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          blockers?: string[] | null
          communication_notes?: string | null
          component_inventory?: Json | null
          conversation_summary?: string | null
          created_at?: string | null
          current_phase?: string | null
          established_styles?: Json | null
          feedback_patterns?: Json | null
          id?: string
          key_decisions?: Json | null
          last_summarized_at?: string | null
          milestones?: Json | null
          next_steps?: string[] | null
          project_id?: string
          project_vision?: string | null
          rejected_approaches?: Json | null
          total_message_count?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "grok_project_memory_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grok_project_memory_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      grok_quality_checks: {
        Row: {
          accessibility_score: number | null
          auto_fixable_count: number | null
          best_practices_score: number | null
          check_duration_ms: number | null
          checked_at: string | null
          fixed_count: number | null
          id: string
          issues: Json | null
          mobile_score: number | null
          overall_score: number | null
          performance_score: number | null
          project_id: string | null
          seo_score: number | null
          suggestions: Json | null
          warnings: Json | null
        }
        Insert: {
          accessibility_score?: number | null
          auto_fixable_count?: number | null
          best_practices_score?: number | null
          check_duration_ms?: number | null
          checked_at?: string | null
          fixed_count?: number | null
          id?: string
          issues?: Json | null
          mobile_score?: number | null
          overall_score?: number | null
          performance_score?: number | null
          project_id?: string | null
          seo_score?: number | null
          suggestions?: Json | null
          warnings?: Json | null
        }
        Update: {
          accessibility_score?: number | null
          auto_fixable_count?: number | null
          best_practices_score?: number | null
          check_duration_ms?: number | null
          checked_at?: string | null
          fixed_count?: number | null
          id?: string
          issues?: Json | null
          mobile_score?: number | null
          overall_score?: number | null
          performance_score?: number | null
          project_id?: string | null
          seo_score?: number | null
          suggestions?: Json | null
          warnings?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "grok_quality_checks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grok_quality_checks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      grok_reference_library: {
        Row: {
          categories: string[] | null
          code_patterns: Json | null
          created_at: string | null
          frameworks: string[] | null
          helpfulness_score: number | null
          id: string
          is_outdated: boolean | null
          key_concepts: string[] | null
          last_verified: string | null
          retrieval_count: number | null
          skill_level: string | null
          source_last_updated: string | null
          source_name: string
          source_type: string | null
          source_url: string | null
          summary: string
          topic: string
          updated_at: string | null
        }
        Insert: {
          categories?: string[] | null
          code_patterns?: Json | null
          created_at?: string | null
          frameworks?: string[] | null
          helpfulness_score?: number | null
          id?: string
          is_outdated?: boolean | null
          key_concepts?: string[] | null
          last_verified?: string | null
          retrieval_count?: number | null
          skill_level?: string | null
          source_last_updated?: string | null
          source_name: string
          source_type?: string | null
          source_url?: string | null
          summary: string
          topic: string
          updated_at?: string | null
        }
        Update: {
          categories?: string[] | null
          code_patterns?: Json | null
          created_at?: string | null
          frameworks?: string[] | null
          helpfulness_score?: number | null
          id?: string
          is_outdated?: boolean | null
          key_concepts?: string[] | null
          last_verified?: string | null
          retrieval_count?: number | null
          skill_level?: string | null
          source_last_updated?: string | null
          source_name?: string
          source_type?: string | null
          source_url?: string | null
          summary?: string
          topic?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      grok_sharing_permissions: {
        Row: {
          can_duplicate: boolean | null
          can_edit: boolean | null
          can_view: boolean | null
          created_at: string | null
          id: string
          owner_id: string | null
          resource_id: string
          resource_type: string
          shared_with_users: string[] | null
          shared_with_workspaces: string[] | null
          updated_at: string | null
          visibility: string
        }
        Insert: {
          can_duplicate?: boolean | null
          can_edit?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          id?: string
          owner_id?: string | null
          resource_id: string
          resource_type: string
          shared_with_users?: string[] | null
          shared_with_workspaces?: string[] | null
          updated_at?: string | null
          visibility?: string
        }
        Update: {
          can_duplicate?: boolean | null
          can_edit?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          id?: string
          owner_id?: string | null
          resource_id?: string
          resource_type?: string
          shared_with_users?: string[] | null
          shared_with_workspaces?: string[] | null
          updated_at?: string | null
          visibility?: string
        }
        Relationships: []
      }
      grok_templates: {
        Row: {
          category: string
          created_at: string | null
          created_by: string | null
          css_template: string | null
          customization_options: Json | null
          description: string | null
          features: string[] | null
          html_template: string
          id: string
          is_featured: boolean | null
          is_premium: boolean | null
          js_template: string | null
          name: string
          preview_image: string | null
          rating: number | null
          slug: string
          subcategory: string | null
          updated_at: string | null
          usage_count: number | null
        }
        Insert: {
          category: string
          created_at?: string | null
          created_by?: string | null
          css_template?: string | null
          customization_options?: Json | null
          description?: string | null
          features?: string[] | null
          html_template: string
          id?: string
          is_featured?: boolean | null
          is_premium?: boolean | null
          js_template?: string | null
          name: string
          preview_image?: string | null
          rating?: number | null
          slug: string
          subcategory?: string | null
          updated_at?: string | null
          usage_count?: number | null
        }
        Update: {
          category?: string
          created_at?: string | null
          created_by?: string | null
          css_template?: string | null
          customization_options?: Json | null
          description?: string | null
          features?: string[] | null
          html_template?: string
          id?: string
          is_featured?: boolean | null
          is_premium?: boolean | null
          js_template?: string | null
          name?: string
          preview_image?: string | null
          rating?: number | null
          slug?: string
          subcategory?: string | null
          updated_at?: string | null
          usage_count?: number | null
        }
        Relationships: []
      }
      grok_tool_calls: {
        Row: {
          completed_at: string | null
          created_at: string | null
          duration_ms: number | null
          error_message: string | null
          id: string
          project_id: string | null
          session_id: string | null
          status: string | null
          tool_input: Json | null
          tool_name: string
          tool_output: Json | null
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          project_id?: string | null
          session_id?: string | null
          status?: string | null
          tool_input?: Json | null
          tool_name: string
          tool_output?: Json | null
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          project_id?: string | null
          session_id?: string | null
          status?: string | null
          tool_input?: Json | null
          tool_name?: string
          tool_output?: Json | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grok_tool_calls_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grok_tool_calls_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grok_tool_calls_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      grok_user_feedback: {
        Row: {
          comment: string | null
          context: Json | null
          created_at: string | null
          feedback_type: string
          id: string
          message_id: string | null
          rating: number | null
          session_id: string | null
          user_id: string | null
        }
        Insert: {
          comment?: string | null
          context?: Json | null
          created_at?: string | null
          feedback_type: string
          id?: string
          message_id?: string | null
          rating?: number | null
          session_id?: string | null
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          context?: Json | null
          created_at?: string | null
          feedback_type?: string
          id?: string
          message_id?: string | null
          rating?: number | null
          session_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      grok_web_knowledge: {
        Row: {
          category: string
          code_snippets: Json | null
          created_at: string | null
          expires_at: string | null
          frameworks: string[] | null
          id: string
          is_outdated: boolean | null
          key_insights: string[] | null
          last_verified_at: string | null
          relevance_score: number | null
          source_name: string | null
          source_url: string | null
          summary: string
          topic: string
          updated_at: string | null
          usage_count: number | null
        }
        Insert: {
          category: string
          code_snippets?: Json | null
          created_at?: string | null
          expires_at?: string | null
          frameworks?: string[] | null
          id?: string
          is_outdated?: boolean | null
          key_insights?: string[] | null
          last_verified_at?: string | null
          relevance_score?: number | null
          source_name?: string | null
          source_url?: string | null
          summary: string
          topic: string
          updated_at?: string | null
          usage_count?: number | null
        }
        Update: {
          category?: string
          code_snippets?: Json | null
          created_at?: string | null
          expires_at?: string | null
          frameworks?: string[] | null
          id?: string
          is_outdated?: boolean | null
          key_insights?: string[] | null
          last_verified_at?: string | null
          relevance_score?: number | null
          source_name?: string | null
          source_url?: string | null
          summary?: string
          topic?: string
          updated_at?: string | null
          usage_count?: number | null
        }
        Relationships: []
      }
      healing_actions: {
        Row: {
          action_type: string
          completed_at: string | null
          created_at: string | null
          details: Json | null
          id: string
          status: string | null
          target: string
          triggered_by: string | null
        }
        Insert: {
          action_type: string
          completed_at?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string
          status?: string | null
          target: string
          triggered_by?: string | null
        }
        Update: {
          action_type?: string
          completed_at?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string
          status?: string | null
          target?: string
          triggered_by?: string | null
        }
        Relationships: []
      }
      healing_actions_library: {
        Row: {
          action_key: string
          auto_deploy: boolean | null
          avg_execution_time_ms: number | null
          category: string
          created_at: string | null
          created_by: string | null
          description: string | null
          failure_count: number | null
          id: string
          is_active: boolean | null
          min_tier: Database["public"]["Enums"]["protection_tier"]
          name: string
          rollback_script: string | null
          script_code: string
          severity: string
          success_count: number | null
          trigger_conditions: Json | null
          updated_at: string | null
          version: number | null
        }
        Insert: {
          action_key: string
          auto_deploy?: boolean | null
          avg_execution_time_ms?: number | null
          category: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          failure_count?: number | null
          id?: string
          is_active?: boolean | null
          min_tier?: Database["public"]["Enums"]["protection_tier"]
          name: string
          rollback_script?: string | null
          script_code: string
          severity: string
          success_count?: number | null
          trigger_conditions?: Json | null
          updated_at?: string | null
          version?: number | null
        }
        Update: {
          action_key?: string
          auto_deploy?: boolean | null
          avg_execution_time_ms?: number | null
          category?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          failure_count?: number | null
          id?: string
          is_active?: boolean | null
          min_tier?: Database["public"]["Enums"]["protection_tier"]
          name?: string
          rollback_script?: string | null
          script_code?: string
          severity?: string
          success_count?: number | null
          trigger_conditions?: Json | null
          updated_at?: string | null
          version?: number | null
        }
        Relationships: []
      }
      health_predictions: {
        Row: {
          ai_recommendation: string | null
          confidence_score: number | null
          created_at: string | null
          description: string | null
          id: string
          predicted_at: string
          prediction_type: string
          resolved: boolean | null
          resolved_at: string | null
          severity: string | null
          title: string
        }
        Insert: {
          ai_recommendation?: string | null
          confidence_score?: number | null
          created_at?: string | null
          description?: string | null
          id?: string
          predicted_at: string
          prediction_type: string
          resolved?: boolean | null
          resolved_at?: string | null
          severity?: string | null
          title: string
        }
        Update: {
          ai_recommendation?: string | null
          confidence_score?: number | null
          created_at?: string | null
          description?: string | null
          id?: string
          predicted_at?: string
          prediction_type?: string
          resolved?: boolean | null
          resolved_at?: string | null
          severity?: string | null
          title?: string
        }
        Relationships: []
      }
      hermes_evolution: {
        Row: {
          agent_id: string | null
          avg_response_time_ms: number | null
          best_performing_template: string | null
          click_rate_avg: number | null
          collaboration_count: number | null
          collaboration_success_rate: number | null
          created_at: string | null
          current_focus: string | null
          evolution_goals: Json | null
          evolution_stage: number | null
          failed_actions: number | null
          id: string
          last_evolution_at: string | null
          messages_sent: number | null
          open_rate_avg: number | null
          stage_name: string | null
          successful_actions: number | null
          total_actions: number | null
          updated_at: string | null
        }
        Insert: {
          agent_id?: string | null
          avg_response_time_ms?: number | null
          best_performing_template?: string | null
          click_rate_avg?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          last_evolution_at?: string | null
          messages_sent?: number | null
          open_rate_avg?: number | null
          stage_name?: string | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Update: {
          agent_id?: string | null
          avg_response_time_ms?: number | null
          best_performing_template?: string | null
          click_rate_avg?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          last_evolution_at?: string | null
          messages_sent?: number | null
          open_rate_avg?: number | null
          stage_name?: string | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      jade_design_patterns: {
        Row: {
          confidence: number | null
          created_at: string
          examples_seen: number | null
          id: string
          is_deprecated: boolean | null
          is_promoted: boolean | null
          last_seen_at: string | null
          pattern_category: string
          pattern_description: string | null
          pattern_indicators: Json | null
          pattern_name: string
          pattern_type: string
          success_rate: number | null
          updated_at: string
          visual_examples: string[] | null
        }
        Insert: {
          confidence?: number | null
          created_at?: string
          examples_seen?: number | null
          id?: string
          is_deprecated?: boolean | null
          is_promoted?: boolean | null
          last_seen_at?: string | null
          pattern_category: string
          pattern_description?: string | null
          pattern_indicators?: Json | null
          pattern_name: string
          pattern_type: string
          success_rate?: number | null
          updated_at?: string
          visual_examples?: string[] | null
        }
        Update: {
          confidence?: number | null
          created_at?: string
          examples_seen?: number | null
          id?: string
          is_deprecated?: boolean | null
          is_promoted?: boolean | null
          last_seen_at?: string | null
          pattern_category?: string
          pattern_description?: string | null
          pattern_indicators?: Json | null
          pattern_name?: string
          pattern_type?: string
          success_rate?: number | null
          updated_at?: string
          visual_examples?: string[] | null
        }
        Relationships: []
      }
      jade_evolution: {
        Row: {
          accuracy_score: number | null
          agent_id: string
          created_at: string
          evaluations_completed: number | null
          evolution_goals: Json | null
          evolution_stage: string | null
          evolved_at: string | null
          generation: number | null
          id: string
          knowledge_score: number | null
          last_evaluation_at: string | null
          last_trend_research_at: string | null
          patterns_learned: number | null
          specializations: string[] | null
          trends_discovered: number | null
          updated_at: string
          user_agreement_rate: number | null
        }
        Insert: {
          accuracy_score?: number | null
          agent_id?: string
          created_at?: string
          evaluations_completed?: number | null
          evolution_goals?: Json | null
          evolution_stage?: string | null
          evolved_at?: string | null
          generation?: number | null
          id?: string
          knowledge_score?: number | null
          last_evaluation_at?: string | null
          last_trend_research_at?: string | null
          patterns_learned?: number | null
          specializations?: string[] | null
          trends_discovered?: number | null
          updated_at?: string
          user_agreement_rate?: number | null
        }
        Update: {
          accuracy_score?: number | null
          agent_id?: string
          created_at?: string
          evaluations_completed?: number | null
          evolution_goals?: Json | null
          evolution_stage?: string | null
          evolved_at?: string | null
          generation?: number | null
          id?: string
          knowledge_score?: number | null
          last_evaluation_at?: string | null
          last_trend_research_at?: string | null
          patterns_learned?: number | null
          specializations?: string[] | null
          trends_discovered?: number | null
          updated_at?: string
          user_agreement_rate?: number | null
        }
        Relationships: []
      }
      jade_learning_signals: {
        Row: {
          confidence_delta: number | null
          context: Json | null
          created_at: string
          evaluation_id: string | null
          id: string
          outcome_positive: boolean | null
          pattern_id: string | null
          signal_type: string
        }
        Insert: {
          confidence_delta?: number | null
          context?: Json | null
          created_at?: string
          evaluation_id?: string | null
          id?: string
          outcome_positive?: boolean | null
          pattern_id?: string | null
          signal_type: string
        }
        Update: {
          confidence_delta?: number | null
          context?: Json | null
          created_at?: string
          evaluation_id?: string | null
          id?: string
          outcome_positive?: boolean | null
          pattern_id?: string | null
          signal_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "jade_learning_signals_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: false
            referencedRelation: "visual_quality_evaluations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jade_learning_signals_pattern_id_fkey"
            columns: ["pattern_id"]
            isOneToOne: false
            referencedRelation: "jade_design_patterns"
            referencedColumns: ["id"]
          },
        ]
      }
      known_devices: {
        Row: {
          created_at: string | null
          custom_name: string | null
          device_fingerprint: string
          device_name: string | null
          device_type: string | null
          first_seen: string | null
          id: string
          is_hidden: boolean | null
          is_trusted: boolean | null
          last_seen: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          custom_name?: string | null
          device_fingerprint: string
          device_name?: string | null
          device_type?: string | null
          first_seen?: string | null
          id?: string
          is_hidden?: boolean | null
          is_trusted?: boolean | null
          last_seen?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          custom_name?: string | null
          device_fingerprint?: string
          device_name?: string | null
          device_type?: string | null
          first_seen?: string | null
          id?: string
          is_hidden?: boolean | null
          is_trusted?: boolean | null
          last_seen?: string | null
          user_id?: string
        }
        Relationships: []
      }
      legal_audits: {
        Row: {
          completed_at: string | null
          created_at: string
          findings: Json | null
          id: string
          project_id: string | null
          recommendations: Json | null
          region: string
          regulations_checked: string[] | null
          score: number | null
          status: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          findings?: Json | null
          id?: string
          project_id?: string | null
          recommendations?: Json | null
          region: string
          regulations_checked?: string[] | null
          score?: number | null
          status?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          findings?: Json | null
          id?: string
          project_id?: string | null
          recommendations?: Json | null
          region?: string
          regulations_checked?: string[] | null
          score?: number | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "legal_audits_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "legal_audits_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_regulations: {
        Row: {
          change_log: Json | null
          description: string | null
          id: string
          is_active: boolean | null
          last_updated: string | null
          official_url: string | null
          region: string
          regulation_code: string
          regulation_name: string
          requirements: Json
          version: number | null
        }
        Insert: {
          change_log?: Json | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          last_updated?: string | null
          official_url?: string | null
          region: string
          regulation_code: string
          regulation_name: string
          requirements?: Json
          version?: number | null
        }
        Update: {
          change_log?: Json | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          last_updated?: string | null
          official_url?: string | null
          region?: string
          regulation_code?: string
          regulation_name?: string
          requirements?: Json
          version?: number | null
        }
        Relationships: []
      }
      lex_compliance_patterns: {
        Row: {
          acceptance_count: number | null
          first_seen_at: string | null
          id: string
          is_deprecated: boolean | null
          is_promoted: boolean | null
          last_used_at: string | null
          modification_count: number | null
          pattern_fingerprint: string
          pattern_name: string | null
          pattern_parameters: Json | null
          pattern_type: string
          regulation_codes: string[] | null
          rejection_count: number | null
          success_rate: number | null
          total_uses: number | null
          updated_at: string | null
        }
        Insert: {
          acceptance_count?: number | null
          first_seen_at?: string | null
          id?: string
          is_deprecated?: boolean | null
          is_promoted?: boolean | null
          last_used_at?: string | null
          modification_count?: number | null
          pattern_fingerprint: string
          pattern_name?: string | null
          pattern_parameters?: Json | null
          pattern_type: string
          regulation_codes?: string[] | null
          rejection_count?: number | null
          success_rate?: number | null
          total_uses?: number | null
          updated_at?: string | null
        }
        Update: {
          acceptance_count?: number | null
          first_seen_at?: string | null
          id?: string
          is_deprecated?: boolean | null
          is_promoted?: boolean | null
          last_used_at?: string | null
          modification_count?: number | null
          pattern_fingerprint?: string
          pattern_name?: string | null
          pattern_parameters?: Json | null
          pattern_type?: string
          regulation_codes?: string[] | null
          rejection_count?: number | null
          success_rate?: number | null
          total_uses?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      lex_evolution_log: {
        Row: {
          after_state: Json | null
          before_state: Json | null
          created_at: string | null
          evolution_type: string
          growth_notes: string | null
          id: string
          knowledge_integrated: number | null
          patterns_deprecated: number | null
          patterns_promoted: number | null
          success_metrics: Json | null
          trigger: string
          version_tag: string | null
        }
        Insert: {
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string | null
          evolution_type: string
          growth_notes?: string | null
          id?: string
          knowledge_integrated?: number | null
          patterns_deprecated?: number | null
          patterns_promoted?: number | null
          success_metrics?: Json | null
          trigger?: string
          version_tag?: string | null
        }
        Update: {
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string | null
          evolution_type?: string
          growth_notes?: string | null
          id?: string
          knowledge_integrated?: number | null
          patterns_deprecated?: number | null
          patterns_promoted?: number | null
          success_metrics?: Json | null
          trigger?: string
          version_tag?: string | null
        }
        Relationships: []
      }
      lex_learning_signals: {
        Row: {
          context: Json | null
          created_at: string | null
          finding_type: string | null
          id: string
          learning_weight: number | null
          outcome_positive: boolean | null
          regulation_code: string | null
          signal_type: string
          source_project_id: string | null
          source_user_id: string | null
        }
        Insert: {
          context?: Json | null
          created_at?: string | null
          finding_type?: string | null
          id?: string
          learning_weight?: number | null
          outcome_positive?: boolean | null
          regulation_code?: string | null
          signal_type: string
          source_project_id?: string | null
          source_user_id?: string | null
        }
        Update: {
          context?: Json | null
          created_at?: string | null
          finding_type?: string | null
          id?: string
          learning_weight?: number | null
          outcome_positive?: boolean | null
          regulation_code?: string | null
          signal_type?: string
          source_project_id?: string | null
          source_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lex_learning_signals_source_user_id_fkey"
            columns: ["source_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "lex_learning_signals_source_user_id_fkey"
            columns: ["source_user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["user_id"]
          },
        ]
      }
      lex_memory: {
        Row: {
          accessed_count: number | null
          category: string
          created_at: string | null
          id: string
          importance: number | null
          is_active: boolean | null
          key: string
          last_accessed_at: string | null
          source: string | null
          updated_at: string | null
          value: Json
          version: number | null
        }
        Insert: {
          accessed_count?: number | null
          category?: string
          created_at?: string | null
          id?: string
          importance?: number | null
          is_active?: boolean | null
          key: string
          last_accessed_at?: string | null
          source?: string | null
          updated_at?: string | null
          value: Json
          version?: number | null
        }
        Update: {
          accessed_count?: number | null
          category?: string
          created_at?: string | null
          id?: string
          importance?: number | null
          is_active?: boolean | null
          key?: string
          last_accessed_at?: string | null
          source?: string | null
          updated_at?: string | null
          value?: Json
          version?: number | null
        }
        Relationships: []
      }
      live_edit_changes: {
        Row: {
          after_content: Json | null
          before_content: Json | null
          change_type: string
          created_at: string | null
          deployed_at: string | null
          error_message: string | null
          grok_prompt: string | null
          grok_response: string | null
          id: string
          project_id: string
          session_id: string | null
          status: string | null
          user_id: string
        }
        Insert: {
          after_content?: Json | null
          before_content?: Json | null
          change_type: string
          created_at?: string | null
          deployed_at?: string | null
          error_message?: string | null
          grok_prompt?: string | null
          grok_response?: string | null
          id?: string
          project_id: string
          session_id?: string | null
          status?: string | null
          user_id: string
        }
        Update: {
          after_content?: Json | null
          before_content?: Json | null
          change_type?: string
          created_at?: string | null
          deployed_at?: string | null
          error_message?: string | null
          grok_prompt?: string | null
          grok_response?: string | null
          id?: string
          project_id?: string
          session_id?: string | null
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_edit_changes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_edit_changes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_edit_changes_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "live_edit_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      live_edit_sessions: {
        Row: {
          changes_count: number | null
          domain: string | null
          expires_at: string
          id: string
          ip_address: string | null
          is_active: boolean | null
          last_activity: string | null
          project_id: string
          started_at: string | null
          token_hash: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          changes_count?: number | null
          domain?: string | null
          expires_at: string
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_activity?: string | null
          project_id: string
          started_at?: string | null
          token_hash: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          changes_count?: number | null
          domain?: string | null
          expires_at?: string
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_activity?: string | null
          project_id?: string
          started_at?: string | null
          token_hash?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_edit_sessions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_edit_sessions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      living_docs: {
        Row: {
          auto_generated: boolean | null
          content: string | null
          created_at: string | null
          description: string | null
          doc_type: string
          id: string
          last_analyzed_at: string | null
          related_path: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          auto_generated?: boolean | null
          content?: string | null
          created_at?: string | null
          description?: string | null
          doc_type: string
          id?: string
          last_analyzed_at?: string | null
          related_path?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          auto_generated?: boolean | null
          content?: string | null
          created_at?: string | null
          description?: string | null
          doc_type?: string
          id?: string
          last_analyzed_at?: string | null
          related_path?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      lumen_evolution: {
        Row: {
          agent_id: string | null
          audits_completed: number | null
          avg_response_time_ms: number | null
          collaboration_count: number | null
          collaboration_success_rate: number | null
          created_at: string | null
          current_focus: string | null
          evolution_goals: Json | null
          evolution_stage: number | null
          failed_actions: number | null
          id: string
          issues_fixed: number | null
          issues_found: number | null
          last_evolution_at: string | null
          stage_name: string | null
          successful_actions: number | null
          total_actions: number | null
          updated_at: string | null
          wcag_compliance_avg: number | null
        }
        Insert: {
          agent_id?: string | null
          audits_completed?: number | null
          avg_response_time_ms?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          issues_fixed?: number | null
          issues_found?: number | null
          last_evolution_at?: string | null
          stage_name?: string | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
          wcag_compliance_avg?: number | null
        }
        Update: {
          agent_id?: string | null
          audits_completed?: number | null
          avg_response_time_ms?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          issues_fixed?: number | null
          issues_found?: number | null
          last_evolution_at?: string | null
          stage_name?: string | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
          wcag_compliance_avg?: number | null
        }
        Relationships: []
      }
      madison_ad_placements: {
        Row: {
          config: Json
          created_at: string | null
          estimated_revenue_cents: number | null
          id: string
          is_active: boolean | null
          performance_metrics: Json | null
          placement_type: string
          position: string
          project_id: string | null
          updated_at: string | null
          user_id: string
          ux_impact_score: number | null
        }
        Insert: {
          config: Json
          created_at?: string | null
          estimated_revenue_cents?: number | null
          id?: string
          is_active?: boolean | null
          performance_metrics?: Json | null
          placement_type: string
          position: string
          project_id?: string | null
          updated_at?: string | null
          user_id: string
          ux_impact_score?: number | null
        }
        Update: {
          config?: Json
          created_at?: string | null
          estimated_revenue_cents?: number | null
          id?: string
          is_active?: boolean | null
          performance_metrics?: Json | null
          placement_type?: string
          position?: string
          project_id?: string | null
          updated_at?: string | null
          user_id?: string
          ux_impact_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "madison_ad_placements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "madison_ad_placements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      madison_campaign_templates: {
        Row: {
          avg_roas: number | null
          budget_recommendation: Json | null
          campaign_type: string
          created_at: string | null
          description: string | null
          expected_metrics: Json | null
          id: string
          is_featured: boolean | null
          name: string
          platform: string | null
          target_audience: Json | null
          template_config: Json
          updated_at: string | null
          usage_count: number | null
        }
        Insert: {
          avg_roas?: number | null
          budget_recommendation?: Json | null
          campaign_type: string
          created_at?: string | null
          description?: string | null
          expected_metrics?: Json | null
          id?: string
          is_featured?: boolean | null
          name: string
          platform?: string | null
          target_audience?: Json | null
          template_config: Json
          updated_at?: string | null
          usage_count?: number | null
        }
        Update: {
          avg_roas?: number | null
          budget_recommendation?: Json | null
          campaign_type?: string
          created_at?: string | null
          description?: string | null
          expected_metrics?: Json | null
          id?: string
          is_featured?: boolean | null
          name?: string
          platform?: string | null
          target_audience?: Json | null
          template_config?: Json
          updated_at?: string | null
          usage_count?: number | null
        }
        Relationships: []
      }
      madison_evolution: {
        Row: {
          ad_placements_optimized: number | null
          agent_id: string | null
          avg_ctr_improvement: number | null
          avg_ux_score: number | null
          campaigns_created: number | null
          collaboration_count: number | null
          collaboration_success_rate: number | null
          created_at: string | null
          current_focus: string | null
          evolution_goals: Json | null
          evolution_stage: number | null
          failed_actions: number | null
          flow_analyses_completed: number | null
          id: string
          last_evolution_at: string | null
          stage_name: string | null
          successful_actions: number | null
          total_actions: number | null
          updated_at: string | null
        }
        Insert: {
          ad_placements_optimized?: number | null
          agent_id?: string | null
          avg_ctr_improvement?: number | null
          avg_ux_score?: number | null
          campaigns_created?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          flow_analyses_completed?: number | null
          id?: string
          last_evolution_at?: string | null
          stage_name?: string | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Update: {
          ad_placements_optimized?: number | null
          agent_id?: string | null
          avg_ctr_improvement?: number | null
          avg_ux_score?: number | null
          campaigns_created?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          flow_analyses_completed?: number | null
          id?: string
          last_evolution_at?: string | null
          stage_name?: string | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      madison_flow_analysis: {
        Row: {
          ad_impact_score: number | null
          analysis_data: Json
          bottlenecks: Json | null
          created_at: string | null
          flow_type: string
          id: string
          project_id: string | null
          recommendations: Json | null
          user_id: string
          ux_score: number | null
        }
        Insert: {
          ad_impact_score?: number | null
          analysis_data: Json
          bottlenecks?: Json | null
          created_at?: string | null
          flow_type: string
          id?: string
          project_id?: string | null
          recommendations?: Json | null
          user_id: string
          ux_score?: number | null
        }
        Update: {
          ad_impact_score?: number | null
          analysis_data?: Json
          bottlenecks?: Json | null
          created_at?: string | null
          flow_type?: string
          id?: string
          project_id?: string | null
          recommendations?: Json | null
          user_id?: string
          ux_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "madison_flow_analysis_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "madison_flow_analysis_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      madison_performance_metrics: {
        Row: {
          bounce_rate_impact: number | null
          clicks: number | null
          created_at: string | null
          ctr: number | null
          id: string
          impressions: number | null
          page_speed_impact_ms: number | null
          period_end: string
          period_start: string
          placement_id: string | null
          project_id: string | null
          revenue_cents: number | null
          rpm: number | null
        }
        Insert: {
          bounce_rate_impact?: number | null
          clicks?: number | null
          created_at?: string | null
          ctr?: number | null
          id?: string
          impressions?: number | null
          page_speed_impact_ms?: number | null
          period_end: string
          period_start: string
          placement_id?: string | null
          project_id?: string | null
          revenue_cents?: number | null
          rpm?: number | null
        }
        Update: {
          bounce_rate_impact?: number | null
          clicks?: number | null
          created_at?: string | null
          ctr?: number | null
          id?: string
          impressions?: number | null
          page_speed_impact_ms?: number | null
          period_end?: string
          period_start?: string
          placement_id?: string | null
          project_id?: string | null
          revenue_cents?: number | null
          rpm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "madison_performance_metrics_placement_id_fkey"
            columns: ["placement_id"]
            isOneToOne: false
            referencedRelation: "madison_ad_placements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "madison_performance_metrics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "madison_performance_metrics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_listings: {
        Row: {
          category: string
          created_at: string | null
          creator_id: string
          css_content: string | null
          description: string | null
          downloads_count: number | null
          html_content: string
          id: string
          is_approved: boolean | null
          is_featured: boolean | null
          is_free: boolean | null
          js_content: string | null
          long_description: string | null
          name: string
          preview_images: string[] | null
          price_cents: number | null
          rating: number | null
          reviews_count: number | null
          tags: string[] | null
          thumbnail_url: string | null
          updated_at: string | null
        }
        Insert: {
          category?: string
          created_at?: string | null
          creator_id: string
          css_content?: string | null
          description?: string | null
          downloads_count?: number | null
          html_content: string
          id?: string
          is_approved?: boolean | null
          is_featured?: boolean | null
          is_free?: boolean | null
          js_content?: string | null
          long_description?: string | null
          name: string
          preview_images?: string[] | null
          price_cents?: number | null
          rating?: number | null
          reviews_count?: number | null
          tags?: string[] | null
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          creator_id?: string
          css_content?: string | null
          description?: string | null
          downloads_count?: number | null
          html_content?: string
          id?: string
          is_approved?: boolean | null
          is_featured?: boolean | null
          is_free?: boolean | null
          js_content?: string | null
          long_description?: string | null
          name?: string
          preview_images?: string[] | null
          price_cents?: number | null
          rating?: number | null
          reviews_count?: number | null
          tags?: string[] | null
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      marketplace_templates: {
        Row: {
          downloads: number | null
          id: string
          is_active: boolean | null
          price_cents: number | null
          published_at: string | null
          rating: number | null
          review_count: number | null
          template_id: string | null
        }
        Insert: {
          downloads?: number | null
          id?: string
          is_active?: boolean | null
          price_cents?: number | null
          published_at?: string | null
          rating?: number | null
          review_count?: number | null
          template_id?: string | null
        }
        Update: {
          downloads?: number | null
          id?: string
          is_active?: boolean | null
          price_cents?: number | null
          published_at?: string | null
          rating?: number | null
          review_count?: number | null
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_templates_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "admin_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      moderator_activity: {
        Row: {
          action_type: string
          created_at: string
          description: string | null
          id: string
          metadata: Json | null
          target_id: string | null
          target_type: string | null
          user_id: string
        }
        Insert: {
          action_type: string
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          target_id?: string | null
          target_type?: string | null
          user_id: string
        }
        Update: {
          action_type?: string
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          target_id?: string | null
          target_type?: string | null
          user_id?: string
        }
        Relationships: []
      }
      moderator_mentorships: {
        Row: {
          completed_at: string | null
          id: string
          mentee_id: string
          mentor_id: string
          notes: string | null
          started_at: string
          status: string | null
        }
        Insert: {
          completed_at?: string | null
          id?: string
          mentee_id: string
          mentor_id: string
          notes?: string | null
          started_at?: string
          status?: string | null
        }
        Update: {
          completed_at?: string | null
          id?: string
          mentee_id?: string
          mentor_id?: string
          notes?: string | null
          started_at?: string
          status?: string | null
        }
        Relationships: []
      }
      phoenix_evolution: {
        Row: {
          agent_id: string | null
          avg_response_time_ms: number | null
          collaboration_count: number | null
          collaboration_success_rate: number | null
          content_created: number | null
          created_at: string | null
          current_focus: string | null
          engagement_rate_avg: number | null
          evolution_goals: Json | null
          evolution_stage: number | null
          failed_actions: number | null
          id: string
          last_evolution_at: string | null
          seo_score_avg: number | null
          stage_name: string | null
          successful_actions: number | null
          top_performing_keywords: string[] | null
          total_actions: number | null
          updated_at: string | null
        }
        Insert: {
          agent_id?: string | null
          avg_response_time_ms?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          content_created?: number | null
          created_at?: string | null
          current_focus?: string | null
          engagement_rate_avg?: number | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          last_evolution_at?: string | null
          seo_score_avg?: number | null
          stage_name?: string | null
          successful_actions?: number | null
          top_performing_keywords?: string[] | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Update: {
          agent_id?: string | null
          avg_response_time_ms?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          content_created?: number | null
          created_at?: string | null
          current_focus?: string | null
          engagement_rate_avg?: number | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          last_evolution_at?: string | null
          seo_score_avg?: number | null
          stage_name?: string | null
          successful_actions?: number | null
          top_performing_keywords?: string[] | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      platform_config: {
        Row: {
          category: string | null
          description: string | null
          key: string
          updated_at: string | null
          updated_by: string | null
          value: Json
        }
        Insert: {
          category?: string | null
          description?: string | null
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value: Json
        }
        Update: {
          category?: string | null
          description?: string | null
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      plugin_registry: {
        Row: {
          author_id: string
          author_name: string | null
          banner_url: string | null
          category: string
          created_at: string | null
          description: string | null
          documentation_url: string | null
          icon_url: string | null
          id: string
          install_count: number | null
          is_featured: boolean | null
          is_free: boolean | null
          is_published: boolean | null
          is_verified: boolean | null
          long_description: string | null
          manifest: Json | null
          name: string
          permissions: Json | null
          price_cents: number | null
          rating_avg: number | null
          rating_count: number | null
          repository_url: string | null
          slug: string
          tags: string[] | null
          updated_at: string | null
          version: string | null
        }
        Insert: {
          author_id: string
          author_name?: string | null
          banner_url?: string | null
          category: string
          created_at?: string | null
          description?: string | null
          documentation_url?: string | null
          icon_url?: string | null
          id?: string
          install_count?: number | null
          is_featured?: boolean | null
          is_free?: boolean | null
          is_published?: boolean | null
          is_verified?: boolean | null
          long_description?: string | null
          manifest?: Json | null
          name: string
          permissions?: Json | null
          price_cents?: number | null
          rating_avg?: number | null
          rating_count?: number | null
          repository_url?: string | null
          slug: string
          tags?: string[] | null
          updated_at?: string | null
          version?: string | null
        }
        Update: {
          author_id?: string
          author_name?: string | null
          banner_url?: string | null
          category?: string
          created_at?: string | null
          description?: string | null
          documentation_url?: string | null
          icon_url?: string | null
          id?: string
          install_count?: number | null
          is_featured?: boolean | null
          is_free?: boolean | null
          is_published?: boolean | null
          is_verified?: boolean | null
          long_description?: string | null
          manifest?: Json | null
          name?: string
          permissions?: Json | null
          price_cents?: number | null
          rating_avg?: number | null
          rating_count?: number | null
          repository_url?: string | null
          slug?: string
          tags?: string[] | null
          updated_at?: string | null
          version?: string | null
        }
        Relationships: []
      }
      plugins: {
        Row: {
          author_id: string | null
          code_url: string | null
          created_at: string | null
          description: string | null
          icon_url: string | null
          id: string
          installs_count: number | null
          is_approved: boolean | null
          is_official: boolean | null
          manifest: Json
          name: string
          rating: number | null
          slug: string
          version: string
        }
        Insert: {
          author_id?: string | null
          code_url?: string | null
          created_at?: string | null
          description?: string | null
          icon_url?: string | null
          id?: string
          installs_count?: number | null
          is_approved?: boolean | null
          is_official?: boolean | null
          manifest?: Json
          name: string
          rating?: number | null
          slug: string
          version?: string
        }
        Update: {
          author_id?: string | null
          code_url?: string | null
          created_at?: string | null
          description?: string | null
          icon_url?: string | null
          id?: string
          installs_count?: number | null
          is_approved?: boolean | null
          is_official?: boolean | null
          manifest?: Json
          name?: string
          rating?: number | null
          slug?: string
          version?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          animations_enabled: boolean | null
          avatar_url: string | null
          badges: string[] | null
          billing_cycle_start: string | null
          created_at: string
          credits_balance: number | null
          credits_rollover: number | null
          credits_used_this_month: number | null
          display_name: string | null
          id: string
          is_lifetime_subscription: boolean | null
          last_active_at: string | null
          last_daily_bonus: string | null
          last_failed_login: string | null
          level: number | null
          locked_until: string | null
          login_attempts: number | null
          preferred_language: string | null
          projects_completed: number | null
          referral_code: string | null
          referral_credits_earned: number | null
          referred_by: string | null
          skill_level: string | null
          sounds_enabled: boolean | null
          streak_days: number | null
          subscription_expires_at: string | null
          subscription_tier:
            | Database["public"]["Enums"]["subscription_tier"]
            | null
          theme: string | null
          total_referrals: number | null
          tutorials_completed: string[] | null
          updated_at: string
          user_id: string
          xp_points: number | null
        }
        Insert: {
          animations_enabled?: boolean | null
          avatar_url?: string | null
          badges?: string[] | null
          billing_cycle_start?: string | null
          created_at?: string
          credits_balance?: number | null
          credits_rollover?: number | null
          credits_used_this_month?: number | null
          display_name?: string | null
          id?: string
          is_lifetime_subscription?: boolean | null
          last_active_at?: string | null
          last_daily_bonus?: string | null
          last_failed_login?: string | null
          level?: number | null
          locked_until?: string | null
          login_attempts?: number | null
          preferred_language?: string | null
          projects_completed?: number | null
          referral_code?: string | null
          referral_credits_earned?: number | null
          referred_by?: string | null
          skill_level?: string | null
          sounds_enabled?: boolean | null
          streak_days?: number | null
          subscription_expires_at?: string | null
          subscription_tier?:
            | Database["public"]["Enums"]["subscription_tier"]
            | null
          theme?: string | null
          total_referrals?: number | null
          tutorials_completed?: string[] | null
          updated_at?: string
          user_id: string
          xp_points?: number | null
        }
        Update: {
          animations_enabled?: boolean | null
          avatar_url?: string | null
          badges?: string[] | null
          billing_cycle_start?: string | null
          created_at?: string
          credits_balance?: number | null
          credits_rollover?: number | null
          credits_used_this_month?: number | null
          display_name?: string | null
          id?: string
          is_lifetime_subscription?: boolean | null
          last_active_at?: string | null
          last_daily_bonus?: string | null
          last_failed_login?: string | null
          level?: number | null
          locked_until?: string | null
          login_attempts?: number | null
          preferred_language?: string | null
          projects_completed?: number | null
          referral_code?: string | null
          referral_credits_earned?: number | null
          referred_by?: string | null
          skill_level?: string | null
          sounds_enabled?: boolean | null
          streak_days?: number | null
          subscription_expires_at?: string | null
          subscription_tier?:
            | Database["public"]["Enums"]["subscription_tier"]
            | null
          theme?: string | null
          total_referrals?: number | null
          tutorials_completed?: string[] | null
          updated_at?: string
          user_id?: string
          xp_points?: number | null
        }
        Relationships: []
      }
      project_analytics: {
        Row: {
          asset_size_bytes: number | null
          avg_time_on_page: number | null
          bounce_rate: number | null
          created_at: string
          date: string
          id: string
          page_load_time: number | null
          project_id: string
          unique_visitors: number | null
          views: number | null
        }
        Insert: {
          asset_size_bytes?: number | null
          avg_time_on_page?: number | null
          bounce_rate?: number | null
          created_at?: string
          date?: string
          id?: string
          page_load_time?: number | null
          project_id: string
          unique_visitors?: number | null
          views?: number | null
        }
        Update: {
          asset_size_bytes?: number | null
          avg_time_on_page?: number | null
          bounce_rate?: number | null
          created_at?: string
          date?: string
          id?: string
          page_load_time?: number | null
          project_id?: string
          unique_visitors?: number | null
          views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "project_analytics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_analytics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      project_assets: {
        Row: {
          created_at: string | null
          description: string | null
          file_name: string
          file_size: number | null
          file_type: string
          file_url: string
          id: string
          project_id: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          file_name: string
          file_size?: number | null
          file_type: string
          file_url: string
          id?: string
          project_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          file_name?: string
          file_size?: number | null
          file_type?: string
          file_url?: string
          id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_assets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_assets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      project_branches: {
        Row: {
          base_version_id: string | null
          created_at: string | null
          created_by: string
          description: string | null
          id: string
          is_default: boolean | null
          is_protected: boolean | null
          name: string
          parent_branch_id: string | null
          project_id: string | null
          updated_at: string | null
        }
        Insert: {
          base_version_id?: string | null
          created_at?: string | null
          created_by: string
          description?: string | null
          id?: string
          is_default?: boolean | null
          is_protected?: boolean | null
          name: string
          parent_branch_id?: string | null
          project_id?: string | null
          updated_at?: string | null
        }
        Update: {
          base_version_id?: string | null
          created_at?: string | null
          created_by?: string
          description?: string | null
          id?: string
          is_default?: boolean | null
          is_protected?: boolean | null
          name?: string
          parent_branch_id?: string | null
          project_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_branches_parent_branch_id_fkey"
            columns: ["parent_branch_id"]
            isOneToOne: false
            referencedRelation: "project_branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_branches_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_branches_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      project_comments: {
        Row: {
          content: string
          created_at: string | null
          element_selector: string | null
          id: string
          parent_id: string | null
          position: Json | null
          project_id: string | null
          resolved: boolean | null
          resolved_at: string | null
          resolved_by: string | null
          thread_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          element_selector?: string | null
          id?: string
          parent_id?: string | null
          position?: Json | null
          project_id?: string | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          thread_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          element_selector?: string | null
          id?: string
          parent_id?: string | null
          position?: Json | null
          project_id?: string | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          thread_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "project_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_comments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_comments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      project_domains: {
        Row: {
          created_at: string | null
          dns_configured: boolean | null
          domain: string
          id: string
          is_primary: boolean | null
          project_id: string
          ssl_status: string | null
          updated_at: string | null
          verification_token: string | null
          verified: boolean | null
        }
        Insert: {
          created_at?: string | null
          dns_configured?: boolean | null
          domain: string
          id?: string
          is_primary?: boolean | null
          project_id: string
          ssl_status?: string | null
          updated_at?: string | null
          verification_token?: string | null
          verified?: boolean | null
        }
        Update: {
          created_at?: string | null
          dns_configured?: boolean | null
          domain?: string
          id?: string
          is_primary?: boolean | null
          project_id?: string
          ssl_status?: string | null
          updated_at?: string | null
          verification_token?: string | null
          verified?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "project_domains_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_domains_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      project_files: {
        Row: {
          content: string | null
          created_at: string | null
          file_name: string
          file_path: string
          file_type: string
          id: string
          is_directory: boolean | null
          parent_path: string | null
          project_id: string
          size_bytes: number | null
          updated_at: string | null
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          file_name: string
          file_path: string
          file_type?: string
          id?: string
          is_directory?: boolean | null
          parent_path?: string | null
          project_id: string
          size_bytes?: number | null
          updated_at?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string | null
          file_name?: string
          file_path?: string
          file_type?: string
          id?: string
          is_directory?: boolean | null
          parent_path?: string | null
          project_id?: string
          size_bytes?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_files_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_files_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      project_health_status: {
        Row: {
          accessibility_score: number | null
          created_at: string
          id: string
          issues: Json | null
          last_scan_at: string | null
          performance_score: number | null
          project_id: string
          security_score: number | null
          seo_score: number | null
          status: string
          updated_at: string
        }
        Insert: {
          accessibility_score?: number | null
          created_at?: string
          id?: string
          issues?: Json | null
          last_scan_at?: string | null
          performance_score?: number | null
          project_id: string
          security_score?: number | null
          seo_score?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          accessibility_score?: number | null
          created_at?: string
          id?: string
          issues?: Json | null
          last_scan_at?: string | null
          performance_score?: number | null
          project_id?: string
          security_score?: number | null
          seo_score?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_health_status_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_health_status_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      project_migrations: {
        Row: {
          applied_at: string | null
          created_at: string | null
          description: string | null
          error_message: string | null
          id: string
          name: string
          project_id: string | null
          rolled_back_at: string | null
          sql_down: string | null
          sql_up: string
          status: string | null
          user_id: string | null
          version_number: number | null
        }
        Insert: {
          applied_at?: string | null
          created_at?: string | null
          description?: string | null
          error_message?: string | null
          id?: string
          name: string
          project_id?: string | null
          rolled_back_at?: string | null
          sql_down?: string | null
          sql_up: string
          status?: string | null
          user_id?: string | null
          version_number?: number | null
        }
        Update: {
          applied_at?: string | null
          created_at?: string | null
          description?: string | null
          error_message?: string | null
          id?: string
          name?: string
          project_id?: string | null
          rolled_back_at?: string | null
          sql_down?: string | null
          sql_up?: string
          status?: string | null
          user_id?: string | null
          version_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "project_migrations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_migrations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      project_pages: {
        Row: {
          created_at: string | null
          css_content: string | null
          html_content: string | null
          id: string
          is_home: boolean | null
          js_content: string | null
          meta_description: string | null
          meta_title: string | null
          project_id: string
          published: boolean | null
          slug: string
          sort_order: number | null
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          css_content?: string | null
          html_content?: string | null
          id?: string
          is_home?: boolean | null
          js_content?: string | null
          meta_description?: string | null
          meta_title?: string | null
          project_id: string
          published?: boolean | null
          slug: string
          sort_order?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          css_content?: string | null
          html_content?: string | null
          id?: string
          is_home?: boolean | null
          js_content?: string | null
          meta_description?: string | null
          meta_title?: string | null
          project_id?: string
          published?: boolean | null
          slug?: string
          sort_order?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_pages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_pages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      project_secrets: {
        Row: {
          created_at: string | null
          description: string | null
          encrypted_value: string
          id: string
          key: string
          project_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          encrypted_value: string
          id?: string
          key: string
          project_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          encrypted_value?: string
          id?: string
          key?: string
          project_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_secrets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_secrets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      project_seo: {
        Row: {
          canonical_url: string | null
          created_at: string | null
          id: string
          issues: Json | null
          keywords: string[] | null
          last_analyzed_at: string | null
          meta_description: string | null
          meta_title: string | null
          og_description: string | null
          og_image: string | null
          og_title: string | null
          project_id: string | null
          robots_txt: string | null
          seo_score: number | null
          sitemap_xml: string | null
          structured_data: Json | null
          twitter_card: string | null
          updated_at: string | null
        }
        Insert: {
          canonical_url?: string | null
          created_at?: string | null
          id?: string
          issues?: Json | null
          keywords?: string[] | null
          last_analyzed_at?: string | null
          meta_description?: string | null
          meta_title?: string | null
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          project_id?: string | null
          robots_txt?: string | null
          seo_score?: number | null
          sitemap_xml?: string | null
          structured_data?: Json | null
          twitter_card?: string | null
          updated_at?: string | null
        }
        Update: {
          canonical_url?: string | null
          created_at?: string | null
          id?: string
          issues?: Json | null
          keywords?: string[] | null
          last_analyzed_at?: string | null
          meta_description?: string | null
          meta_title?: string | null
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          project_id?: string | null
          robots_txt?: string | null
          seo_score?: number | null
          sitemap_xml?: string | null
          structured_data?: Json | null
          twitter_card?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_seo_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_seo_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      project_showcases: {
        Row: {
          builder_display_name: string | null
          category: string | null
          created_at: string
          featured_at: string | null
          id: string
          is_featured: boolean | null
          preview_image_url: string | null
          project_id: string
          score: number
          show_builder_name: boolean | null
          tags: string[] | null
          tier: string
          updated_at: string
          upvotes: number | null
          user_id: string
          view_count: number | null
        }
        Insert: {
          builder_display_name?: string | null
          category?: string | null
          created_at?: string
          featured_at?: string | null
          id?: string
          is_featured?: boolean | null
          preview_image_url?: string | null
          project_id: string
          score: number
          show_builder_name?: boolean | null
          tags?: string[] | null
          tier: string
          updated_at?: string
          upvotes?: number | null
          user_id: string
          view_count?: number | null
        }
        Update: {
          builder_display_name?: string | null
          category?: string | null
          created_at?: string
          featured_at?: string | null
          id?: string
          is_featured?: boolean | null
          preview_image_url?: string | null
          project_id?: string
          score?: number
          show_builder_name?: boolean | null
          tags?: string[] | null
          tier?: string
          updated_at?: string
          upvotes?: number | null
          user_id?: string
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "project_showcases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_showcases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      project_versions: {
        Row: {
          branch: string | null
          commit_hash: string | null
          commit_message: string | null
          created_at: string
          created_by: string | null
          css_content: string | null
          description: string | null
          html_content: string | null
          id: string
          is_auto_save: boolean | null
          js_content: string | null
          parent_version_id: string | null
          project_id: string
          trigger_action: string | null
          version_name: string
          version_number: number
        }
        Insert: {
          branch?: string | null
          commit_hash?: string | null
          commit_message?: string | null
          created_at?: string
          created_by?: string | null
          css_content?: string | null
          description?: string | null
          html_content?: string | null
          id?: string
          is_auto_save?: boolean | null
          js_content?: string | null
          parent_version_id?: string | null
          project_id: string
          trigger_action?: string | null
          version_name: string
          version_number?: number
        }
        Update: {
          branch?: string | null
          commit_hash?: string | null
          commit_message?: string | null
          created_at?: string
          created_by?: string | null
          css_content?: string | null
          description?: string | null
          html_content?: string | null
          id?: string
          is_auto_save?: boolean | null
          js_content?: string | null
          parent_version_id?: string | null
          project_id?: string
          trigger_action?: string | null
          version_name?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_versions_parent_version_id_fkey"
            columns: ["parent_version_id"]
            isOneToOne: false
            referencedRelation: "project_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_versions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_versions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          chat_session_id: string | null
          content: Json | null
          created_at: string
          css_content: string | null
          description: string | null
          hide_branding: boolean | null
          html_content: string | null
          id: string
          initial_context: Json | null
          is_public: boolean | null
          is_published: boolean | null
          js_content: string | null
          last_ai_summary: string | null
          project_context: string | null
          published_at: string | null
          published_url: string | null
          r2_key: string | null
          site_name: string | null
          template_id: string | null
          title: string
          updated_at: string
          user_id: string
          version_count: number | null
        }
        Insert: {
          chat_session_id?: string | null
          content?: Json | null
          created_at?: string
          css_content?: string | null
          description?: string | null
          hide_branding?: boolean | null
          html_content?: string | null
          id?: string
          initial_context?: Json | null
          is_public?: boolean | null
          is_published?: boolean | null
          js_content?: string | null
          last_ai_summary?: string | null
          project_context?: string | null
          published_at?: string | null
          published_url?: string | null
          r2_key?: string | null
          site_name?: string | null
          template_id?: string | null
          title: string
          updated_at?: string
          user_id: string
          version_count?: number | null
        }
        Update: {
          chat_session_id?: string | null
          content?: Json | null
          created_at?: string
          css_content?: string | null
          description?: string | null
          hide_branding?: boolean | null
          html_content?: string | null
          id?: string
          initial_context?: Json | null
          is_public?: boolean | null
          is_published?: boolean | null
          js_content?: string | null
          last_ai_summary?: string | null
          project_context?: string | null
          published_at?: string | null
          published_url?: string | null
          r2_key?: string | null
          site_name?: string | null
          template_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          version_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_chat_session_id_fkey"
            columns: ["chat_session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      protection_badges: {
        Row: {
          badge_type: string
          created_at: string | null
          display_settings: Json | null
          embed_code: string | null
          id: string
          is_active: boolean | null
          subscription_id: string
          updated_at: string | null
          verification_token: string
          verifications_count: number | null
          views_count: number | null
        }
        Insert: {
          badge_type: string
          created_at?: string | null
          display_settings?: Json | null
          embed_code?: string | null
          id?: string
          is_active?: boolean | null
          subscription_id: string
          updated_at?: string | null
          verification_token?: string
          verifications_count?: number | null
          views_count?: number | null
        }
        Update: {
          badge_type?: string
          created_at?: string | null
          display_settings?: Json | null
          embed_code?: string | null
          id?: string
          is_active?: boolean | null
          subscription_id?: string
          updated_at?: string | null
          verification_token?: string
          verifications_count?: number | null
          views_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "protection_badges_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: true
            referencedRelation: "alexander_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      protection_events: {
        Row: {
          action_taken: string | null
          created_at: string | null
          description: string | null
          event_type: Database["public"]["Enums"]["protection_event_type"]
          healing_action_id: string | null
          healing_status:
            | Database["public"]["Enums"]["healing_action_status"]
            | null
          id: string
          metadata: Json | null
          resolved_at: string | null
          response_time_ms: number | null
          severity: string | null
          subscription_id: string
          threat_category: string | null
          threat_source: string | null
          title: string
        }
        Insert: {
          action_taken?: string | null
          created_at?: string | null
          description?: string | null
          event_type: Database["public"]["Enums"]["protection_event_type"]
          healing_action_id?: string | null
          healing_status?:
            | Database["public"]["Enums"]["healing_action_status"]
            | null
          id?: string
          metadata?: Json | null
          resolved_at?: string | null
          response_time_ms?: number | null
          severity?: string | null
          subscription_id: string
          threat_category?: string | null
          threat_source?: string | null
          title: string
        }
        Update: {
          action_taken?: string | null
          created_at?: string | null
          description?: string | null
          event_type?: Database["public"]["Enums"]["protection_event_type"]
          healing_action_id?: string | null
          healing_status?:
            | Database["public"]["Enums"]["healing_action_status"]
            | null
          id?: string
          metadata?: Json | null
          resolved_at?: string | null
          response_time_ms?: number | null
          severity?: string | null
          subscription_id?: string
          threat_category?: string | null
          threat_source?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "protection_events_healing_action_id_fkey"
            columns: ["healing_action_id"]
            isOneToOne: false
            referencedRelation: "healing_actions_library"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protection_events_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "alexander_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      protection_health_scores: {
        Row: {
          compliance_score: number | null
          healings_performed: number | null
          id: string
          overall_score: number
          performance_score: number | null
          recorded_at: string | null
          reliability_score: number | null
          scan_details: Json | null
          security_score: number | null
          subscription_id: string
          threats_blocked: number | null
        }
        Insert: {
          compliance_score?: number | null
          healings_performed?: number | null
          id?: string
          overall_score: number
          performance_score?: number | null
          recorded_at?: string | null
          reliability_score?: number | null
          scan_details?: Json | null
          security_score?: number | null
          subscription_id: string
          threats_blocked?: number | null
        }
        Update: {
          compliance_score?: number | null
          healings_performed?: number | null
          id?: string
          overall_score?: number
          performance_score?: number | null
          recorded_at?: string | null
          reliability_score?: number | null
          scan_details?: Json | null
          security_score?: number | null
          subscription_id?: string
          threats_blocked?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "protection_health_scores_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "alexander_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      quick_confirmations: {
        Row: {
          auto_cancelled: boolean | null
          change_id: string | null
          confirmed: boolean | null
          confirmed_at: string | null
          created_at: string | null
          id: string
          undo_available_until: string | null
        }
        Insert: {
          auto_cancelled?: boolean | null
          change_id?: string | null
          confirmed?: boolean | null
          confirmed_at?: string | null
          created_at?: string | null
          id?: string
          undo_available_until?: string | null
        }
        Update: {
          auto_cancelled?: boolean | null
          change_id?: string | null
          confirmed?: boolean | null
          confirmed_at?: string | null
          created_at?: string | null
          id?: string
          undo_available_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quick_confirmations_change_id_fkey"
            columns: ["change_id"]
            isOneToOne: false
            referencedRelation: "control_room_changes"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limits: {
        Row: {
          blocked_until: string | null
          created_at: string | null
          endpoint: string
          id: string
          identifier: string
          request_count: number | null
          window_start: string | null
        }
        Insert: {
          blocked_until?: string | null
          created_at?: string | null
          endpoint: string
          id?: string
          identifier: string
          request_count?: number | null
          window_start?: string | null
        }
        Update: {
          blocked_until?: string | null
          created_at?: string | null
          endpoint?: string
          id?: string
          identifier?: string
          request_count?: number | null
          window_start?: string | null
        }
        Relationships: []
      }
      redemption_codes: {
        Row: {
          benefit_value: Json
          campaign_name: string | null
          campaign_source: string | null
          code: string
          code_type: string
          created_at: string | null
          created_by: string | null
          current_uses: number | null
          description: string | null
          id: string
          is_active: boolean | null
          max_uses: number | null
          max_uses_per_user: number | null
          new_users_only: boolean | null
          required_current_tier: string[] | null
          updated_at: string | null
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          benefit_value?: Json
          campaign_name?: string | null
          campaign_source?: string | null
          code: string
          code_type: string
          created_at?: string | null
          created_by?: string | null
          current_uses?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          max_uses_per_user?: number | null
          new_users_only?: boolean | null
          required_current_tier?: string[] | null
          updated_at?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          benefit_value?: Json
          campaign_name?: string | null
          campaign_source?: string | null
          code?: string
          code_type?: string
          created_at?: string | null
          created_by?: string | null
          current_uses?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          max_uses_per_user?: number | null
          new_users_only?: boolean | null
          required_current_tier?: string[] | null
          updated_at?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      referrals: {
        Row: {
          completed_at: string | null
          created_at: string
          credits_awarded: number | null
          id: string
          referral_code: string
          referred_id: string
          referrer_id: string
          status: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          credits_awarded?: number | null
          id?: string
          referral_code: string
          referred_id: string
          referrer_id: string
          status?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          credits_awarded?: number | null
          id?: string
          referral_code?: string
          referred_id?: string
          referrer_id?: string
          status?: string
        }
        Relationships: []
      }
      review_board_agent_reports: {
        Row: {
          agent_commentary: string | null
          agent_id: string
          agent_name: string
          blocking_issues: Json | null
          completed_at: string | null
          confidence_score: number | null
          created_at: string | null
          error_message: string | null
          grade: string | null
          id: string
          passed: boolean | null
          quick_wins: Json | null
          review_duration_ms: number | null
          score: number | null
          session_id: string | null
          status: string | null
          suggestions: Json | null
          warnings: Json | null
          weight: number | null
          weighted_score: number | null
        }
        Insert: {
          agent_commentary?: string | null
          agent_id: string
          agent_name: string
          blocking_issues?: Json | null
          completed_at?: string | null
          confidence_score?: number | null
          created_at?: string | null
          error_message?: string | null
          grade?: string | null
          id?: string
          passed?: boolean | null
          quick_wins?: Json | null
          review_duration_ms?: number | null
          score?: number | null
          session_id?: string | null
          status?: string | null
          suggestions?: Json | null
          warnings?: Json | null
          weight?: number | null
          weighted_score?: number | null
        }
        Update: {
          agent_commentary?: string | null
          agent_id?: string
          agent_name?: string
          blocking_issues?: Json | null
          completed_at?: string | null
          confidence_score?: number | null
          created_at?: string | null
          error_message?: string | null
          grade?: string | null
          id?: string
          passed?: boolean | null
          quick_wins?: Json | null
          review_duration_ms?: number | null
          score?: number | null
          session_id?: string | null
          status?: string | null
          suggestions?: Json | null
          warnings?: Json | null
          weight?: number | null
          weighted_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "review_board_agent_reports_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "review_board_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      review_board_sessions: {
        Row: {
          blocking_issues: number | null
          bypass_reason: string | null
          bypassed_at: string | null
          bypassed_by: string | null
          commander_summary: string | null
          completed_at: string | null
          created_at: string | null
          eggburt_final_verdict: string | null
          id: string
          improvement_priorities: Json | null
          initiated_by: string | null
          overall_grade: string | null
          overall_score: number | null
          project_id: string
          project_title: string | null
          project_url: string | null
          publish_approved: boolean | null
          started_at: string | null
          status: string | null
          trigger_type: string
          updated_at: string | null
          user_bypassed: boolean | null
          warning_issues: number | null
        }
        Insert: {
          blocking_issues?: number | null
          bypass_reason?: string | null
          bypassed_at?: string | null
          bypassed_by?: string | null
          commander_summary?: string | null
          completed_at?: string | null
          created_at?: string | null
          eggburt_final_verdict?: string | null
          id?: string
          improvement_priorities?: Json | null
          initiated_by?: string | null
          overall_grade?: string | null
          overall_score?: number | null
          project_id: string
          project_title?: string | null
          project_url?: string | null
          publish_approved?: boolean | null
          started_at?: string | null
          status?: string | null
          trigger_type: string
          updated_at?: string | null
          user_bypassed?: boolean | null
          warning_issues?: number | null
        }
        Update: {
          blocking_issues?: number | null
          bypass_reason?: string | null
          bypassed_at?: string | null
          bypassed_by?: string | null
          commander_summary?: string | null
          completed_at?: string | null
          created_at?: string | null
          eggburt_final_verdict?: string | null
          id?: string
          improvement_priorities?: Json | null
          initiated_by?: string | null
          overall_grade?: string | null
          overall_score?: number | null
          project_id?: string
          project_title?: string | null
          project_url?: string | null
          publish_approved?: boolean | null
          started_at?: string | null
          status?: string | null
          trigger_type?: string
          updated_at?: string | null
          user_bypassed?: boolean | null
          warning_issues?: number | null
        }
        Relationships: []
      }
      review_improvement_items: {
        Row: {
          agent_id: string
          auto_fix_action: Json | null
          auto_fixable: boolean | null
          category: string | null
          code_snippet: string | null
          created_at: string | null
          description: string | null
          file_path: string | null
          fixed_at: string | null
          fixed_by: string | null
          id: string
          line_number: number | null
          report_id: string | null
          session_id: string | null
          severity: string | null
          status: string | null
          suggested_fix: string | null
          title: string
        }
        Insert: {
          agent_id: string
          auto_fix_action?: Json | null
          auto_fixable?: boolean | null
          category?: string | null
          code_snippet?: string | null
          created_at?: string | null
          description?: string | null
          file_path?: string | null
          fixed_at?: string | null
          fixed_by?: string | null
          id?: string
          line_number?: number | null
          report_id?: string | null
          session_id?: string | null
          severity?: string | null
          status?: string | null
          suggested_fix?: string | null
          title: string
        }
        Update: {
          agent_id?: string
          auto_fix_action?: Json | null
          auto_fixable?: boolean | null
          category?: string | null
          code_snippet?: string | null
          created_at?: string | null
          description?: string | null
          file_path?: string | null
          fixed_at?: string | null
          fixed_by?: string | null
          id?: string
          line_number?: number | null
          report_id?: string | null
          session_id?: string | null
          severity?: string | null
          status?: string | null
          suggested_fix?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_improvement_items_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "review_board_agent_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_improvement_items_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "review_board_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      role_applications: {
        Row: {
          application_text: string | null
          cohort_id: string | null
          created_at: string
          experience: string | null
          id: string
          motivation: string | null
          quiz_score: number | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_notes: string | null
          role: Database["public"]["Enums"]["app_role"]
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          application_text?: string | null
          cohort_id?: string | null
          created_at?: string
          experience?: string | null
          id?: string
          motivation?: string | null
          quiz_score?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          role: Database["public"]["Enums"]["app_role"]
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          application_text?: string | null
          cohort_id?: string | null
          created_at?: string
          experience?: string | null
          id?: string
          motivation?: string | null
          quiz_score?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_applications_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "tester_cohorts"
            referencedColumns: ["id"]
          },
        ]
      }
      role_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          cohort_id: string | null
          created_at: string
          expires_at: string | null
          id: string
          notes: string | null
          role: Database["public"]["Enums"]["app_role"]
          status: string | null
          tier_level: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          cohort_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          notes?: string | null
          role: Database["public"]["Enums"]["app_role"]
          status?: string | null
          tier_level?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          cohort_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          notes?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          status?: string | null
          tier_level?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      role_benefits: {
        Row: {
          api_access: boolean | null
          created_at: string
          custom_branding: boolean | null
          daily_bonus_credits: number | null
          id: string
          max_rollover: number | null
          max_sessions: number | null
          metadata: Json | null
          monthly_credits: number | null
          premium_templates: boolean | null
          priority_support: boolean | null
          referral_revenue_share: number | null
          role: Database["public"]["Enums"]["app_role"]
          subscription_tier: string
          updated_at: string
        }
        Insert: {
          api_access?: boolean | null
          created_at?: string
          custom_branding?: boolean | null
          daily_bonus_credits?: number | null
          id?: string
          max_rollover?: number | null
          max_sessions?: number | null
          metadata?: Json | null
          monthly_credits?: number | null
          premium_templates?: boolean | null
          priority_support?: boolean | null
          referral_revenue_share?: number | null
          role: Database["public"]["Enums"]["app_role"]
          subscription_tier: string
          updated_at?: string
        }
        Update: {
          api_access?: boolean | null
          created_at?: string
          custom_branding?: boolean | null
          daily_bonus_credits?: number | null
          id?: string
          max_rollover?: number | null
          max_sessions?: number | null
          metadata?: Json | null
          monthly_credits?: number | null
          premium_templates?: boolean | null
          priority_support?: boolean | null
          referral_revenue_share?: number | null
          role?: Database["public"]["Enums"]["app_role"]
          subscription_tier?: string
          updated_at?: string
        }
        Relationships: []
      }
      sage_evolution: {
        Row: {
          agent_id: string | null
          articles_created: number | null
          articles_updated: number | null
          avg_response_time_ms: number | null
          collaboration_count: number | null
          collaboration_success_rate: number | null
          created_at: string | null
          current_focus: string | null
          evolution_goals: Json | null
          evolution_stage: number | null
          failed_actions: number | null
          id: string
          knowledge_gaps_filled: number | null
          last_evolution_at: string | null
          stage_name: string | null
          successful_actions: number | null
          total_actions: number | null
          updated_at: string | null
          user_satisfaction_avg: number | null
        }
        Insert: {
          agent_id?: string | null
          articles_created?: number | null
          articles_updated?: number | null
          avg_response_time_ms?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          knowledge_gaps_filled?: number | null
          last_evolution_at?: string | null
          stage_name?: string | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
          user_satisfaction_avg?: number | null
        }
        Update: {
          agent_id?: string | null
          articles_created?: number | null
          articles_updated?: number | null
          avg_response_time_ms?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          knowledge_gaps_filled?: number | null
          last_evolution_at?: string | null
          stage_name?: string | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
          user_satisfaction_avg?: number | null
        }
        Relationships: []
      }
      scheduled_audits: {
        Row: {
          alert_threshold: number | null
          created_at: string | null
          email_on_complete: boolean | null
          frequency: string
          id: string
          is_active: boolean | null
          last_run: string | null
          last_run_score: number | null
          next_run: string
          project_id: string | null
          regions: string[]
          updated_at: string | null
          user_id: string
        }
        Insert: {
          alert_threshold?: number | null
          created_at?: string | null
          email_on_complete?: boolean | null
          frequency: string
          id?: string
          is_active?: boolean | null
          last_run?: string | null
          last_run_score?: number | null
          next_run: string
          project_id?: string | null
          regions: string[]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          alert_threshold?: number | null
          created_at?: string | null
          email_on_complete?: boolean | null
          frequency?: string
          id?: string
          is_active?: boolean | null
          last_run?: string | null
          last_run_score?: number | null
          next_run?: string
          project_id?: string | null
          regions?: string[]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_audits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "scheduled_audits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["user_id"]
          },
        ]
      }
      scraping_rate_limits: {
        Row: {
          created_at: string
          domain: string
          id: string
          request_count: number
          user_id: string
          window_start: string
        }
        Insert: {
          created_at?: string
          domain: string
          id?: string
          request_count?: number
          user_id: string
          window_start?: string
        }
        Update: {
          created_at?: string
          domain?: string
          id?: string
          request_count?: number
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      security_events: {
        Row: {
          created_at: string
          details: Json | null
          event_type: Database["public"]["Enums"]["security_event_type"]
          grok_analysis: string | null
          id: string
          recommended_action: string | null
          resolved: boolean | null
          resolved_at: string | null
          resolved_by: string | null
          severity: Database["public"]["Enums"]["security_severity"]
          source_ip: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          details?: Json | null
          event_type: Database["public"]["Enums"]["security_event_type"]
          grok_analysis?: string | null
          id?: string
          recommended_action?: string | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: Database["public"]["Enums"]["security_severity"]
          source_ip?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          details?: Json | null
          event_type?: Database["public"]["Enums"]["security_event_type"]
          grok_analysis?: string | null
          id?: string
          recommended_action?: string | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: Database["public"]["Enums"]["security_severity"]
          source_ip?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      security_scans: {
        Row: {
          completed_at: string | null
          findings_count: number | null
          id: string
          scan_type: string
          started_at: string
          status: Database["public"]["Enums"]["scan_status"]
          summary: string | null
          triggered_by: string | null
        }
        Insert: {
          completed_at?: string | null
          findings_count?: number | null
          id?: string
          scan_type?: string
          started_at?: string
          status?: Database["public"]["Enums"]["scan_status"]
          summary?: string | null
          triggered_by?: string | null
        }
        Update: {
          completed_at?: string | null
          findings_count?: number | null
          id?: string
          scan_type?: string
          started_at?: string
          status?: Database["public"]["Enums"]["scan_status"]
          summary?: string | null
          triggered_by?: string | null
        }
        Relationships: []
      }
      session_limits: {
        Row: {
          id: string
          max_sessions: number
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string | null
          warn_on_exceed: boolean | null
        }
        Insert: {
          id?: string
          max_sessions?: number
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string | null
          warn_on_exceed?: boolean | null
        }
        Update: {
          id?: string
          max_sessions?: number
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string | null
          warn_on_exceed?: boolean | null
        }
        Relationships: []
      }
      session_replays: {
        Row: {
          console_logs: Json | null
          created_at: string | null
          duration_ms: number | null
          ended_at: string | null
          errors: Json | null
          events: Json
          id: string
          metadata: Json | null
          network_requests: Json | null
          project_id: string | null
          user_id: string
        }
        Insert: {
          console_logs?: Json | null
          created_at?: string | null
          duration_ms?: number | null
          ended_at?: string | null
          errors?: Json | null
          events?: Json
          id?: string
          metadata?: Json | null
          network_requests?: Json | null
          project_id?: string | null
          user_id: string
        }
        Update: {
          console_logs?: Json | null
          created_at?: string | null
          duration_ms?: number | null
          ended_at?: string | null
          errors?: Json | null
          events?: Json
          id?: string
          metadata?: Json | null
          network_requests?: Json | null
          project_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_replays_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_replays_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      site_components: {
        Row: {
          component_name: string
          component_path: string
          component_type: string
          created_at: string
          current_hash: string | null
          dependencies: string[] | null
          description: string | null
          id: string
          is_critical: boolean | null
          last_modified: string | null
          updated_at: string
        }
        Insert: {
          component_name: string
          component_path: string
          component_type: string
          created_at?: string
          current_hash?: string | null
          dependencies?: string[] | null
          description?: string | null
          id?: string
          is_critical?: boolean | null
          last_modified?: string | null
          updated_at?: string
        }
        Update: {
          component_name?: string
          component_path?: string
          component_type?: string
          created_at?: string
          current_hash?: string | null
          dependencies?: string[] | null
          description?: string | null
          id?: string
          is_critical?: boolean | null
          last_modified?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      site_fingerprints: {
        Row: {
          created_at: string | null
          domain: string | null
          fingerprint_hash: string
          id: string
          project_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          domain?: string | null
          fingerprint_hash: string
          id?: string
          project_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          domain?: string | null
          fingerprint_hash?: string
          id?: string
          project_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "site_fingerprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "site_fingerprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      snippet_share_links: {
        Row: {
          allow_duplicate: boolean | null
          allow_edit: boolean | null
          created_at: string | null
          expires_at: string | null
          id: string
          share_token: string
          snippet_id: string
          view_count: number | null
        }
        Insert: {
          allow_duplicate?: boolean | null
          allow_edit?: boolean | null
          created_at?: string | null
          expires_at?: string | null
          id?: string
          share_token?: string
          snippet_id: string
          view_count?: number | null
        }
        Update: {
          allow_duplicate?: boolean | null
          allow_edit?: boolean | null
          created_at?: string | null
          expires_at?: string | null
          id?: string
          share_token?: string
          snippet_id?: string
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "snippet_share_links_snippet_id_fkey"
            columns: ["snippet_id"]
            isOneToOne: false
            referencedRelation: "code_snippets"
            referencedColumns: ["id"]
          },
        ]
      }
      solution_attempts: {
        Row: {
          attempted_at: string
          feedback: string | null
          id: string
          project_id: string | null
          resolved_at: string | null
          solution_id: string
          user_id: string
          worked: boolean | null
        }
        Insert: {
          attempted_at?: string
          feedback?: string | null
          id?: string
          project_id?: string | null
          resolved_at?: string | null
          solution_id: string
          user_id: string
          worked?: boolean | null
        }
        Update: {
          attempted_at?: string
          feedback?: string | null
          id?: string
          project_id?: string | null
          resolved_at?: string | null
          solution_id?: string
          user_id?: string
          worked?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "solution_attempts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solution_attempts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solution_attempts_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: false
            referencedRelation: "solution_knowledge"
            referencedColumns: ["id"]
          },
        ]
      }
      solution_knowledge: {
        Row: {
          accepted: boolean | null
          affected_files: string[] | null
          community_votes: number | null
          context_requirements: Json | null
          created_at: string
          created_by: string | null
          downvotes: number | null
          expert_verified: boolean | null
          failure_count: number
          id: string
          is_active: boolean
          last_used_at: string | null
          last_verified_at: string | null
          learned_at: string | null
          problem_category: string
          problem_description: string
          problem_signature: string
          rejected_reason: string | null
          search_vector: unknown
          solution_code: string | null
          solution_explanation: string
          source_pattern_id: string | null
          source_type: string | null
          success_count: number
          updated_at: string
          upvotes: number | null
        }
        Insert: {
          accepted?: boolean | null
          affected_files?: string[] | null
          community_votes?: number | null
          context_requirements?: Json | null
          created_at?: string
          created_by?: string | null
          downvotes?: number | null
          expert_verified?: boolean | null
          failure_count?: number
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          last_verified_at?: string | null
          learned_at?: string | null
          problem_category: string
          problem_description: string
          problem_signature: string
          rejected_reason?: string | null
          search_vector?: unknown
          solution_code?: string | null
          solution_explanation: string
          source_pattern_id?: string | null
          source_type?: string | null
          success_count?: number
          updated_at?: string
          upvotes?: number | null
        }
        Update: {
          accepted?: boolean | null
          affected_files?: string[] | null
          community_votes?: number | null
          context_requirements?: Json | null
          created_at?: string
          created_by?: string | null
          downvotes?: number | null
          expert_verified?: boolean | null
          failure_count?: number
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          last_verified_at?: string | null
          learned_at?: string | null
          problem_category?: string
          problem_description?: string
          problem_signature?: string
          rejected_reason?: string | null
          search_vector?: unknown
          solution_code?: string | null
          solution_explanation?: string
          source_pattern_id?: string | null
          source_type?: string | null
          success_count?: number
          updated_at?: string
          upvotes?: number | null
        }
        Relationships: []
      }
      sterling_evolution: {
        Row: {
          agent_id: string | null
          avg_conversion_improvement: number | null
          checkout_audits: number | null
          collaboration_count: number | null
          collaboration_success_rate: number | null
          created_at: string | null
          current_focus: string | null
          evolution_goals: Json | null
          evolution_stage: number | null
          failed_actions: number | null
          id: string
          last_evolution_at: string | null
          market_insights_generated: number | null
          pricing_optimizations: number | null
          revenue_generated_cents: number | null
          stage_name: string | null
          stores_created: number | null
          successful_actions: number | null
          total_actions: number | null
          updated_at: string | null
        }
        Insert: {
          agent_id?: string | null
          avg_conversion_improvement?: number | null
          checkout_audits?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          last_evolution_at?: string | null
          market_insights_generated?: number | null
          pricing_optimizations?: number | null
          revenue_generated_cents?: number | null
          stage_name?: string | null
          stores_created?: number | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Update: {
          agent_id?: string | null
          avg_conversion_improvement?: number | null
          checkout_audits?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          last_evolution_at?: string | null
          market_insights_generated?: number | null
          pricing_optimizations?: number | null
          revenue_generated_cents?: number | null
          stage_name?: string | null
          stores_created?: number | null
          successful_actions?: number | null
          total_actions?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      sterling_market_insights: {
        Row: {
          category: string
          created_at: string | null
          data: Json
          expires_at: string | null
          id: string
          industry: string | null
          insight_type: string
          is_verified: boolean | null
          relevance_score: number | null
          source_name: string | null
          summary: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          category: string
          created_at?: string | null
          data: Json
          expires_at?: string | null
          id?: string
          industry?: string | null
          insight_type: string
          is_verified?: boolean | null
          relevance_score?: number | null
          source_name?: string | null
          summary?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          data?: Json
          expires_at?: string | null
          id?: string
          industry?: string | null
          insight_type?: string
          is_verified?: boolean | null
          relevance_score?: number | null
          source_name?: string | null
          summary?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      sterling_monetization_profiles: {
        Row: {
          business_model: string | null
          checkout_config: Json | null
          created_at: string | null
          current_revenue_cents: number | null
          id: string
          payment_provider: string | null
          pricing_strategy: string | null
          pricing_tiers: Json | null
          project_id: string | null
          revenue_goals: Json | null
          target_market: string | null
          updated_at: string | null
          upsell_strategies: Json | null
          user_id: string
        }
        Insert: {
          business_model?: string | null
          checkout_config?: Json | null
          created_at?: string | null
          current_revenue_cents?: number | null
          id?: string
          payment_provider?: string | null
          pricing_strategy?: string | null
          pricing_tiers?: Json | null
          project_id?: string | null
          revenue_goals?: Json | null
          target_market?: string | null
          updated_at?: string | null
          upsell_strategies?: Json | null
          user_id: string
        }
        Update: {
          business_model?: string | null
          checkout_config?: Json | null
          created_at?: string | null
          current_revenue_cents?: number | null
          id?: string
          payment_provider?: string | null
          pricing_strategy?: string | null
          pricing_tiers?: Json | null
          project_id?: string | null
          revenue_goals?: Json | null
          target_market?: string | null
          updated_at?: string | null
          upsell_strategies?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sterling_monetization_profiles_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sterling_monetization_profiles_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      sterling_pricing_templates: {
        Row: {
          avg_conversion_rate: number | null
          category: string
          created_at: string | null
          description: string | null
          id: string
          is_featured: boolean | null
          name: string
          success_metrics: Json | null
          template_config: Json
          updated_at: string | null
          usage_count: number | null
        }
        Insert: {
          avg_conversion_rate?: number | null
          category: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_featured?: boolean | null
          name: string
          success_metrics?: Json | null
          template_config: Json
          updated_at?: string | null
          usage_count?: number | null
        }
        Update: {
          avg_conversion_rate?: number | null
          category?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_featured?: boolean | null
          name?: string
          success_metrics?: Json | null
          template_config?: Json
          updated_at?: string | null
          usage_count?: number | null
        }
        Relationships: []
      }
      sterling_revenue_audits: {
        Row: {
          audit_type: string
          completed_at: string | null
          created_at: string | null
          findings: Json | null
          id: string
          implemented_actions: Json | null
          priority_actions: Json | null
          project_id: string | null
          recommendations: Json | null
          revenue_opportunity_cents: number | null
          score: number | null
          status: string | null
          user_id: string
        }
        Insert: {
          audit_type: string
          completed_at?: string | null
          created_at?: string | null
          findings?: Json | null
          id?: string
          implemented_actions?: Json | null
          priority_actions?: Json | null
          project_id?: string | null
          recommendations?: Json | null
          revenue_opportunity_cents?: number | null
          score?: number | null
          status?: string | null
          user_id: string
        }
        Update: {
          audit_type?: string
          completed_at?: string | null
          created_at?: string | null
          findings?: Json | null
          id?: string
          implemented_actions?: Json | null
          priority_actions?: Json | null
          project_id?: string | null
          recommendations?: Json | null
          revenue_opportunity_cents?: number | null
          score?: number | null
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sterling_revenue_audits_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sterling_revenue_audits_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      store_orders: {
        Row: {
          created_at: string | null
          currency: string | null
          customer_email: string
          id: string
          items: Json | null
          project_id: string | null
          shipping_address: Json | null
          status: string | null
          stripe_payment_intent: string | null
          stripe_session_id: string | null
          stripe_subscription_id: string | null
          total_cents: number
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          currency?: string | null
          customer_email: string
          id?: string
          items?: Json | null
          project_id?: string | null
          shipping_address?: Json | null
          status?: string | null
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          stripe_subscription_id?: string | null
          total_cents: number
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          currency?: string | null
          customer_email?: string
          id?: string
          items?: Json | null
          project_id?: string | null
          shipping_address?: Json | null
          status?: string | null
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          stripe_subscription_id?: string | null
          total_cents?: number
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_orders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_orders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      store_products: {
        Row: {
          active: boolean | null
          billing_interval: string | null
          created_at: string | null
          currency: string | null
          description: string | null
          id: string
          image_url: string | null
          is_subscription: boolean | null
          name: string
          price_cents: number
          project_id: string | null
          stripe_price_id: string | null
          stripe_product_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          active?: boolean | null
          billing_interval?: string | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_subscription?: boolean | null
          name: string
          price_cents: number
          project_id?: string | null
          stripe_price_id?: string | null
          stripe_product_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          active?: boolean | null
          billing_interval?: string | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_subscription?: boolean | null
          name?: string
          price_cents?: number
          project_id?: string | null
          stripe_price_id?: string | null
          stripe_product_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_products_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_products_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      synthetic_actions: {
        Row: {
          action_type: string
          console_logs: Json | null
          created_at: string
          error_message: string | null
          id: string
          network_requests: Json | null
          response_time_ms: number | null
          result: string
          screenshot_url: string | null
          session_id: string
          target: string | null
          target_selector: string | null
          value: string | null
        }
        Insert: {
          action_type: string
          console_logs?: Json | null
          created_at?: string
          error_message?: string | null
          id?: string
          network_requests?: Json | null
          response_time_ms?: number | null
          result?: string
          screenshot_url?: string | null
          session_id: string
          target?: string | null
          target_selector?: string | null
          value?: string | null
        }
        Update: {
          action_type?: string
          console_logs?: Json | null
          created_at?: string
          error_message?: string | null
          id?: string
          network_requests?: Json | null
          response_time_ms?: number | null
          result?: string
          screenshot_url?: string | null
          session_id?: string
          target?: string | null
          target_selector?: string | null
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "synthetic_actions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "synthetic_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      synthetic_agent_accounts: {
        Row: {
          access_level: Database["public"]["Enums"]["synthetic_access_level"]
          agent_id: string
          created_at: string
          email: string
          id: string
          is_active: boolean
          last_used_at: string | null
          password_hash: string
          profile_data: Json
          project_id: string
          updated_at: string
        }
        Insert: {
          access_level: Database["public"]["Enums"]["synthetic_access_level"]
          agent_id: string
          created_at?: string
          email: string
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          password_hash: string
          profile_data?: Json
          project_id: string
          updated_at?: string
        }
        Update: {
          access_level?: Database["public"]["Enums"]["synthetic_access_level"]
          agent_id?: string
          created_at?: string
          email?: string
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          password_hash?: string
          profile_data?: Json
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "synthetic_agent_accounts_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "synthetic_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_agent_accounts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_agent_accounts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      synthetic_agent_evolution: {
        Row: {
          accuracy_score: number | null
          agent_id: string
          bugs_confirmed: number
          created_at: string
          evolution_goals: Json | null
          evolution_stage: Database["public"]["Enums"]["evolution_stage"]
          evolved_at: string
          false_positive_count: number
          false_positive_rate: number | null
          generation: number
          id: string
          knowledge_score: number | null
          knowledge_snapshot: Json | null
          lineage_id: string
          mentor_agent_id: string | null
          moderator_graduation_at: string | null
          parent_agent_id: string | null
          specializations: string[] | null
          tests_completed: number
          updated_at: string
        }
        Insert: {
          accuracy_score?: number | null
          agent_id: string
          bugs_confirmed?: number
          created_at?: string
          evolution_goals?: Json | null
          evolution_stage?: Database["public"]["Enums"]["evolution_stage"]
          evolved_at?: string
          false_positive_count?: number
          false_positive_rate?: number | null
          generation?: number
          id?: string
          knowledge_score?: number | null
          knowledge_snapshot?: Json | null
          lineage_id: string
          mentor_agent_id?: string | null
          moderator_graduation_at?: string | null
          parent_agent_id?: string | null
          specializations?: string[] | null
          tests_completed?: number
          updated_at?: string
        }
        Update: {
          accuracy_score?: number | null
          agent_id?: string
          bugs_confirmed?: number
          created_at?: string
          evolution_goals?: Json | null
          evolution_stage?: Database["public"]["Enums"]["evolution_stage"]
          evolved_at?: string
          false_positive_count?: number
          false_positive_rate?: number | null
          generation?: number
          id?: string
          knowledge_score?: number | null
          knowledge_snapshot?: Json | null
          lineage_id?: string
          mentor_agent_id?: string | null
          moderator_graduation_at?: string | null
          parent_agent_id?: string | null
          specializations?: string[] | null
          tests_completed?: number
          updated_at?: string
        }
        Relationships: []
      }
      synthetic_agent_metrics: {
        Row: {
          agent_id: string
          avg_test_duration_ms: number | null
          bugs_found: number | null
          created_at: string | null
          false_positives: number | null
          id: string
          period_start: string
          tests_run: number | null
        }
        Insert: {
          agent_id: string
          avg_test_duration_ms?: number | null
          bugs_found?: number | null
          created_at?: string | null
          false_positives?: number | null
          id?: string
          period_start: string
          tests_run?: number | null
        }
        Update: {
          agent_id?: string
          avg_test_duration_ms?: number | null
          bugs_found?: number | null
          created_at?: string | null
          false_positives?: number | null
          id?: string
          period_start?: string
          tests_run?: number | null
        }
        Relationships: []
      }
      synthetic_agents: {
        Row: {
          access_level: Database["public"]["Enums"]["synthetic_access_level"]
          accuracy_score: number | null
          avatar_url: string | null
          behavior_config: Json
          bugs_confirmed: number | null
          capabilities: string[]
          created_at: string
          description: string
          evolution_goals: Json | null
          evolution_stage: string | null
          generation: number | null
          id: string
          is_active: boolean
          knowledge_inheritance: Json | null
          knowledge_score: number | null
          lineage_id: string | null
          mentor_agent_id: string | null
          name: string
          persona: Database["public"]["Enums"]["synthetic_agent_persona"]
          tests_completed: number | null
          updated_at: string
        }
        Insert: {
          access_level?: Database["public"]["Enums"]["synthetic_access_level"]
          accuracy_score?: number | null
          avatar_url?: string | null
          behavior_config?: Json
          bugs_confirmed?: number | null
          capabilities?: string[]
          created_at?: string
          description: string
          evolution_goals?: Json | null
          evolution_stage?: string | null
          generation?: number | null
          id: string
          is_active?: boolean
          knowledge_inheritance?: Json | null
          knowledge_score?: number | null
          lineage_id?: string | null
          mentor_agent_id?: string | null
          name: string
          persona: Database["public"]["Enums"]["synthetic_agent_persona"]
          tests_completed?: number | null
          updated_at?: string
        }
        Update: {
          access_level?: Database["public"]["Enums"]["synthetic_access_level"]
          accuracy_score?: number | null
          avatar_url?: string | null
          behavior_config?: Json
          bugs_confirmed?: number | null
          capabilities?: string[]
          created_at?: string
          description?: string
          evolution_goals?: Json | null
          evolution_stage?: string | null
          generation?: number | null
          id?: string
          is_active?: boolean
          knowledge_inheritance?: Json | null
          knowledge_score?: number | null
          lineage_id?: string | null
          mentor_agent_id?: string | null
          name?: string
          persona?: Database["public"]["Enums"]["synthetic_agent_persona"]
          tests_completed?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      synthetic_app_ideas: {
        Row: {
          avg_score: number | null
          category: string
          complexity: string | null
          created_at: string | null
          features: Json | null
          id: string
          idea: string
          last_built_at: string | null
          times_built: number | null
          updated_at: string | null
        }
        Insert: {
          avg_score?: number | null
          category: string
          complexity?: string | null
          created_at?: string | null
          features?: Json | null
          id?: string
          idea: string
          last_built_at?: string | null
          times_built?: number | null
          updated_at?: string | null
        }
        Update: {
          avg_score?: number | null
          category?: string
          complexity?: string | null
          created_at?: string | null
          features?: Json | null
          id?: string
          idea?: string
          last_built_at?: string | null
          times_built?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      synthetic_certifications: {
        Row: {
          certification_type: string
          created_at: string
          criteria_results: Json
          id: string
          passed: boolean
          project_id: string
          run_id: string
          score: number
          valid_until: string | null
        }
        Insert: {
          certification_type?: string
          created_at?: string
          criteria_results?: Json
          id?: string
          passed: boolean
          project_id: string
          run_id: string
          score: number
          valid_until?: string | null
        }
        Update: {
          certification_type?: string
          created_at?: string
          criteria_results?: Json
          id?: string
          passed?: boolean
          project_id?: string
          run_id?: string
          score?: number
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "synthetic_certifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_certifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_certifications_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "synthetic_test_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      synthetic_daily_builds: {
        Row: {
          agent_id: string
          build_date: string | null
          build_quality_score: number | null
          completed_at: string | null
          created_at: string | null
          error_message: string | null
          findings_count: number | null
          generated_html: string | null
          generation_time_ms: number | null
          id: string
          idea_id: string | null
          idea_text: string | null
          improvements_suggested: Json | null
          patterns_discovered: Json | null
          publish_time_ms: number | null
          published_url: string | null
          site_name: string | null
          status: string | null
          test_run_id: string | null
          test_score: number | null
          test_time_ms: number | null
          total_time_ms: number | null
        }
        Insert: {
          agent_id: string
          build_date?: string | null
          build_quality_score?: number | null
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          findings_count?: number | null
          generated_html?: string | null
          generation_time_ms?: number | null
          id?: string
          idea_id?: string | null
          idea_text?: string | null
          improvements_suggested?: Json | null
          patterns_discovered?: Json | null
          publish_time_ms?: number | null
          published_url?: string | null
          site_name?: string | null
          status?: string | null
          test_run_id?: string | null
          test_score?: number | null
          test_time_ms?: number | null
          total_time_ms?: number | null
        }
        Update: {
          agent_id?: string
          build_date?: string | null
          build_quality_score?: number | null
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          findings_count?: number | null
          generated_html?: string | null
          generation_time_ms?: number | null
          id?: string
          idea_id?: string | null
          idea_text?: string | null
          improvements_suggested?: Json | null
          patterns_discovered?: Json | null
          publish_time_ms?: number | null
          published_url?: string | null
          site_name?: string | null
          status?: string | null
          test_run_id?: string | null
          test_score?: number | null
          test_time_ms?: number | null
          total_time_ms?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "synthetic_daily_builds_idea_id_fkey"
            columns: ["idea_id"]
            isOneToOne: false
            referencedRelation: "synthetic_app_ideas"
            referencedColumns: ["id"]
          },
        ]
      }
      synthetic_findings: {
        Row: {
          agent_id: string
          ai_analysis: Json | null
          ai_suggestion: string | null
          created_at: string
          description: string
          element_selector: string | null
          fixed_at: string | null
          id: string
          page_url: string | null
          project_id: string
          reproduction_steps: Json | null
          reviewed_at: string | null
          reviewed_by: string | null
          run_id: string
          screenshot_url: string | null
          session_id: string | null
          severity: Database["public"]["Enums"]["synthetic_finding_severity"]
          status: Database["public"]["Enums"]["synthetic_finding_status"]
          title: string
          type: Database["public"]["Enums"]["synthetic_finding_type"]
          updated_at: string
        }
        Insert: {
          agent_id: string
          ai_analysis?: Json | null
          ai_suggestion?: string | null
          created_at?: string
          description: string
          element_selector?: string | null
          fixed_at?: string | null
          id?: string
          page_url?: string | null
          project_id: string
          reproduction_steps?: Json | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          run_id: string
          screenshot_url?: string | null
          session_id?: string | null
          severity: Database["public"]["Enums"]["synthetic_finding_severity"]
          status?: Database["public"]["Enums"]["synthetic_finding_status"]
          title: string
          type: Database["public"]["Enums"]["synthetic_finding_type"]
          updated_at?: string
        }
        Update: {
          agent_id?: string
          ai_analysis?: Json | null
          ai_suggestion?: string | null
          created_at?: string
          description?: string
          element_selector?: string | null
          fixed_at?: string | null
          id?: string
          page_url?: string | null
          project_id?: string
          reproduction_steps?: Json | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          run_id?: string
          screenshot_url?: string | null
          session_id?: string | null
          severity?: Database["public"]["Enums"]["synthetic_finding_severity"]
          status?: Database["public"]["Enums"]["synthetic_finding_status"]
          title?: string
          type?: Database["public"]["Enums"]["synthetic_finding_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "synthetic_findings_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "synthetic_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_findings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_findings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_findings_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "synthetic_test_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_findings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "synthetic_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      synthetic_schedules: {
        Row: {
          agents: string[] | null
          alert_threshold: number | null
          created_at: string | null
          created_by: string | null
          cron_expression: string | null
          enabled: boolean | null
          focus_areas: string[] | null
          id: string
          last_run_at: string | null
          next_run_at: string | null
          project_id: string | null
          schedule_type: string | null
        }
        Insert: {
          agents?: string[] | null
          alert_threshold?: number | null
          created_at?: string | null
          created_by?: string | null
          cron_expression?: string | null
          enabled?: boolean | null
          focus_areas?: string[] | null
          id?: string
          last_run_at?: string | null
          next_run_at?: string | null
          project_id?: string | null
          schedule_type?: string | null
        }
        Update: {
          agents?: string[] | null
          alert_threshold?: number | null
          created_at?: string | null
          created_by?: string | null
          cron_expression?: string | null
          enabled?: boolean | null
          focus_areas?: string[] | null
          id?: string
          last_run_at?: string | null
          next_run_at?: string | null
          project_id?: string | null
          schedule_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "synthetic_schedules_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_schedules_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      synthetic_sessions: {
        Row: {
          actions_performed: number
          agent_id: string
          auth_token_encrypted: string | null
          created_at: string
          ended_at: string | null
          errors_encountered: number
          findings_count: number
          id: string
          metadata: Json | null
          pages_visited: number
          project_id: string
          run_id: string
          started_at: string
          status: Database["public"]["Enums"]["synthetic_session_status"]
          test_account_id: string | null
        }
        Insert: {
          actions_performed?: number
          agent_id: string
          auth_token_encrypted?: string | null
          created_at?: string
          ended_at?: string | null
          errors_encountered?: number
          findings_count?: number
          id?: string
          metadata?: Json | null
          pages_visited?: number
          project_id: string
          run_id: string
          started_at?: string
          status?: Database["public"]["Enums"]["synthetic_session_status"]
          test_account_id?: string | null
        }
        Update: {
          actions_performed?: number
          agent_id?: string
          auth_token_encrypted?: string | null
          created_at?: string
          ended_at?: string | null
          errors_encountered?: number
          findings_count?: number
          id?: string
          metadata?: Json | null
          pages_visited?: number
          project_id?: string
          run_id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["synthetic_session_status"]
          test_account_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "synthetic_sessions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "synthetic_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_sessions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_sessions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_sessions_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "synthetic_test_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      synthetic_test_accounts: {
        Row: {
          access_level: string | null
          agent_id: string | null
          created_at: string | null
          email: string
          id: string
          is_active: boolean | null
          last_used_at: string | null
          password_encrypted: string
          profile_data: Json | null
          project_id: string | null
        }
        Insert: {
          access_level?: string | null
          agent_id?: string | null
          created_at?: string | null
          email: string
          id?: string
          is_active?: boolean | null
          last_used_at?: string | null
          password_encrypted: string
          profile_data?: Json | null
          project_id?: string | null
        }
        Update: {
          access_level?: string | null
          agent_id?: string | null
          created_at?: string | null
          email?: string
          id?: string
          is_active?: boolean | null
          last_used_at?: string | null
          password_encrypted?: string
          profile_data?: Json | null
          project_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "synthetic_test_accounts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_test_accounts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      synthetic_test_cases: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          expected_results: Json | null
          id: string
          is_global: boolean | null
          name: string
          project_id: string | null
          steps: Json
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          expected_results?: Json | null
          id?: string
          is_global?: boolean | null
          name: string
          project_id?: string | null
          steps?: Json
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          expected_results?: Json | null
          id?: string
          is_global?: boolean | null
          name?: string
          project_id?: string | null
          steps?: Json
        }
        Relationships: []
      }
      synthetic_test_runs: {
        Row: {
          agents: string[]
          completed_at: string | null
          created_at: string
          error_message: string | null
          focus_areas: string[] | null
          id: string
          initiated_by: string
          project_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["synthetic_run_status"]
          summary: Json | null
          test_plan: Json
          updated_at: string
        }
        Insert: {
          agents: string[]
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          focus_areas?: string[] | null
          id?: string
          initiated_by: string
          project_id: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["synthetic_run_status"]
          summary?: Json | null
          test_plan?: Json
          updated_at?: string
        }
        Update: {
          agents?: string[]
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          focus_areas?: string[] | null
          id?: string
          initiated_by?: string
          project_id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["synthetic_run_status"]
          summary?: Json | null
          test_plan?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "synthetic_test_runs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synthetic_test_runs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      system_alerts: {
        Row: {
          acknowledged: boolean | null
          acknowledged_at: string | null
          acknowledged_by: string | null
          alert_type: string
          created_at: string | null
          details: Json | null
          id: string
          message: string
          severity: string
        }
        Insert: {
          acknowledged?: boolean | null
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type: string
          created_at?: string | null
          details?: Json | null
          id?: string
          message: string
          severity: string
        }
        Update: {
          acknowledged?: boolean | null
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          message?: string
          severity?: string
        }
        Relationships: []
      }
      team_permissions: {
        Row: {
          expires_at: string | null
          granted_at: string | null
          granted_by: string
          id: string
          permission: string
          team_id: string
          user_id: string
        }
        Insert: {
          expires_at?: string | null
          granted_at?: string | null
          granted_by: string
          id?: string
          permission: string
          team_id: string
          user_id: string
        }
        Update: {
          expires_at?: string | null
          granted_at?: string | null
          granted_by?: string
          id?: string
          permission?: string
          team_id?: string
          user_id?: string
        }
        Relationships: []
      }
      template_purchases: {
        Row: {
          id: string
          price_paid: number
          purchased_at: string | null
          template_id: string
          user_id: string
        }
        Insert: {
          id?: string
          price_paid: number
          purchased_at?: string | null
          template_id: string
          user_id: string
        }
        Update: {
          id?: string
          price_paid?: number
          purchased_at?: string | null
          template_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "template_purchases_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_purchases_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings_public"
            referencedColumns: ["id"]
          },
        ]
      }
      template_remixes: {
        Row: {
          created_at: string | null
          id: string
          is_public: boolean | null
          original_template_id: string | null
          project_id: string | null
          remix_count: number | null
          remixed_by: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_public?: boolean | null
          original_template_id?: string | null
          project_id?: string | null
          remix_count?: number | null
          remixed_by: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_public?: boolean | null
          original_template_id?: string | null
          project_id?: string | null
          remix_count?: number | null
          remixed_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "template_remixes_original_template_id_fkey"
            columns: ["original_template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_remixes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_remixes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects_public"
            referencedColumns: ["id"]
          },
        ]
      }
      template_reviews: {
        Row: {
          created_at: string | null
          id: string
          rating: number
          review_text: string | null
          template_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          rating: number
          review_text?: string | null
          template_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          rating?: number
          review_text?: string | null
          template_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "template_reviews_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_reviews_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings_public"
            referencedColumns: ["id"]
          },
        ]
      }
      templates: {
        Row: {
          category: string
          content: Json | null
          created_at: string
          description: string | null
          difficulty: string | null
          id: string
          is_featured: boolean | null
          is_remixable: boolean | null
          name: string
          original_author_id: string | null
          remix_count: number | null
          thumbnail_url: string | null
        }
        Insert: {
          category: string
          content?: Json | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          id?: string
          is_featured?: boolean | null
          is_remixable?: boolean | null
          name: string
          original_author_id?: string | null
          remix_count?: number | null
          thumbnail_url?: string | null
        }
        Update: {
          category?: string
          content?: Json | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          id?: string
          is_featured?: boolean | null
          is_remixable?: boolean | null
          name?: string
          original_author_id?: string | null
          remix_count?: number | null
          thumbnail_url?: string | null
        }
        Relationships: []
      }
      tempo_evolution: {
        Row: {
          agent_id: string | null
          automations_executed: number | null
          avg_response_time_ms: number | null
          collaboration_count: number | null
          collaboration_success_rate: number | null
          created_at: string | null
          current_focus: string | null
          evolution_goals: Json | null
          evolution_stage: number | null
          failed_actions: number | null
          id: string
          last_evolution_at: string | null
          reliability_score: number | null
          stage_name: string | null
          successful_actions: number | null
          time_saved_hours: number | null
          total_actions: number | null
          updated_at: string | null
          workflows_created: number | null
        }
        Insert: {
          agent_id?: string | null
          automations_executed?: number | null
          avg_response_time_ms?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          last_evolution_at?: string | null
          reliability_score?: number | null
          stage_name?: string | null
          successful_actions?: number | null
          time_saved_hours?: number | null
          total_actions?: number | null
          updated_at?: string | null
          workflows_created?: number | null
        }
        Update: {
          agent_id?: string | null
          automations_executed?: number | null
          avg_response_time_ms?: number | null
          collaboration_count?: number | null
          collaboration_success_rate?: number | null
          created_at?: string | null
          current_focus?: string | null
          evolution_goals?: Json | null
          evolution_stage?: number | null
          failed_actions?: number | null
          id?: string
          last_evolution_at?: string | null
          reliability_score?: number | null
          stage_name?: string | null
          successful_actions?: number | null
          time_saved_hours?: number | null
          total_actions?: number | null
          updated_at?: string | null
          workflows_created?: number | null
        }
        Relationships: []
      }
      tester_cohorts: {
        Row: {
          created_at: string
          created_by: string | null
          current_testers: number | null
          description: string | null
          ends_at: string
          focus_areas: Json | null
          id: string
          max_testers: number | null
          name: string
          requirements: Json | null
          rewards: Json | null
          starts_at: string
          status: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          current_testers?: number | null
          description?: string | null
          ends_at: string
          focus_areas?: Json | null
          id: string
          max_testers?: number | null
          name: string
          requirements?: Json | null
          rewards?: Json | null
          starts_at: string
          status?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          current_testers?: number | null
          description?: string | null
          ends_at?: string
          focus_areas?: Json | null
          id?: string
          max_testers?: number | null
          name?: string
          requirements?: Json | null
          rewards?: Json | null
          starts_at?: string
          status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tutorials: {
        Row: {
          category: string
          created_at: string | null
          description: string | null
          difficulty: string | null
          duration_seconds: number | null
          id: string
          is_featured: boolean | null
          order_index: number | null
          steps: Json | null
          thumbnail_url: string | null
          title: string
          transcript: string | null
          updated_at: string | null
          video_url: string | null
          view_count: number | null
          xp_reward: number | null
        }
        Insert: {
          category?: string
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          duration_seconds?: number | null
          id?: string
          is_featured?: boolean | null
          order_index?: number | null
          steps?: Json | null
          thumbnail_url?: string | null
          title: string
          transcript?: string | null
          updated_at?: string | null
          video_url?: string | null
          view_count?: number | null
          xp_reward?: number | null
        }
        Update: {
          category?: string
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          duration_seconds?: number | null
          id?: string
          is_featured?: boolean | null
          order_index?: number | null
          steps?: Json | null
          thumbnail_url?: string | null
          title?: string
          transcript?: string | null
          updated_at?: string | null
          video_url?: string | null
          view_count?: number | null
          xp_reward?: number | null
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_description: string | null
          achievement_icon: string | null
          achievement_id: string
          achievement_name: string
          earned_at: string
          id: string
          user_id: string
          xp_reward: number | null
        }
        Insert: {
          achievement_description?: string | null
          achievement_icon?: string | null
          achievement_id: string
          achievement_name: string
          earned_at?: string
          id?: string
          user_id: string
          xp_reward?: number | null
        }
        Update: {
          achievement_description?: string | null
          achievement_icon?: string | null
          achievement_id?: string
          achievement_name?: string
          earned_at?: string
          id?: string
          user_id?: string
          xp_reward?: number | null
        }
        Relationships: []
      }
      user_behavior_patterns: {
        Row: {
          anomaly_score: number | null
          created_at: string | null
          flagged: boolean | null
          id: string
          ip_address: string | null
          pattern_data: Json | null
          pattern_type: string
          user_id: string | null
        }
        Insert: {
          anomaly_score?: number | null
          created_at?: string | null
          flagged?: boolean | null
          id?: string
          ip_address?: string | null
          pattern_data?: Json | null
          pattern_type: string
          user_id?: string | null
        }
        Update: {
          anomaly_score?: number | null
          created_at?: string | null
          flagged?: boolean | null
          id?: string
          ip_address?: string | null
          pattern_data?: Json | null
          pattern_type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_command_prefs: {
        Row: {
          custom_aliases: Json | null
          default_chat_mode: string | null
          favorite_commands: string[] | null
          grok_speaks_enabled: boolean | null
          id: string
          recent_commands: Json | null
          updated_at: string | null
          user_id: string
          voice_mode_enabled: boolean | null
        }
        Insert: {
          custom_aliases?: Json | null
          default_chat_mode?: string | null
          favorite_commands?: string[] | null
          grok_speaks_enabled?: boolean | null
          id?: string
          recent_commands?: Json | null
          updated_at?: string | null
          user_id: string
          voice_mode_enabled?: boolean | null
        }
        Update: {
          custom_aliases?: Json | null
          default_chat_mode?: string | null
          favorite_commands?: string[] | null
          grok_speaks_enabled?: boolean | null
          id?: string
          recent_commands?: Json | null
          updated_at?: string | null
          user_id?: string
          voice_mode_enabled?: boolean | null
        }
        Relationships: []
      }
      user_custom_themes: {
        Row: {
          category: string | null
          colors: Json
          created_at: string | null
          description: string | null
          id: string
          is_public: boolean | null
          name: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          category?: string | null
          colors: Json
          created_at?: string | null
          description?: string | null
          id?: string
          is_public?: boolean | null
          name: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          category?: string | null
          colors?: Json
          created_at?: string | null
          description?: string | null
          id?: string
          is_public?: boolean | null
          name?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_grok_profiles: {
        Row: {
          avg_rounds_to_acceptance: number | null
          avg_session_length: number | null
          celebration_preferences: Json | null
          coding_patterns: Json | null
          common_feedback: Json | null
          common_project_types: Json | null
          communication_style: string | null
          created_at: string
          current_skill_score: number | null
          design_preferences: Json | null
          favorite_celebration: string | null
          first_met_at: string | null
          frustration_count: number | null
          frustration_indicators: Json | null
          frustration_sensitivity: number | null
          growth_velocity: number | null
          id: string
          improvement_areas: Json | null
          interaction_count: number | null
          interaction_milestones: Json | null
          last_frustration_detected_at: string | null
          last_topics: Json | null
          learning_preferences: Json | null
          learning_style: string | null
          mentorship_level: string | null
          mood_history: Json | null
          nickname: string | null
          preferred_frameworks: Json | null
          preferred_greeting_style: string | null
          preferred_response_mode: string | null
          preferred_template_categories: string[] | null
          preferred_tone: string | null
          preferred_ui_libraries: Json | null
          project_count: number | null
          relationship_stage: string | null
          response_length_preference: string | null
          revenue_goals: Json | null
          strengths: Json | null
          successful_completions: number | null
          successful_patterns: Json | null
          suggested_challenges: Json | null
          total_hours_together: number | null
          total_projects_together: number | null
          total_successful_completions: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avg_rounds_to_acceptance?: number | null
          avg_session_length?: number | null
          celebration_preferences?: Json | null
          coding_patterns?: Json | null
          common_feedback?: Json | null
          common_project_types?: Json | null
          communication_style?: string | null
          created_at?: string
          current_skill_score?: number | null
          design_preferences?: Json | null
          favorite_celebration?: string | null
          first_met_at?: string | null
          frustration_count?: number | null
          frustration_indicators?: Json | null
          frustration_sensitivity?: number | null
          growth_velocity?: number | null
          id?: string
          improvement_areas?: Json | null
          interaction_count?: number | null
          interaction_milestones?: Json | null
          last_frustration_detected_at?: string | null
          last_topics?: Json | null
          learning_preferences?: Json | null
          learning_style?: string | null
          mentorship_level?: string | null
          mood_history?: Json | null
          nickname?: string | null
          preferred_frameworks?: Json | null
          preferred_greeting_style?: string | null
          preferred_response_mode?: string | null
          preferred_template_categories?: string[] | null
          preferred_tone?: string | null
          preferred_ui_libraries?: Json | null
          project_count?: number | null
          relationship_stage?: string | null
          response_length_preference?: string | null
          revenue_goals?: Json | null
          strengths?: Json | null
          successful_completions?: number | null
          successful_patterns?: Json | null
          suggested_challenges?: Json | null
          total_hours_together?: number | null
          total_projects_together?: number | null
          total_successful_completions?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avg_rounds_to_acceptance?: number | null
          avg_session_length?: number | null
          celebration_preferences?: Json | null
          coding_patterns?: Json | null
          common_feedback?: Json | null
          common_project_types?: Json | null
          communication_style?: string | null
          created_at?: string
          current_skill_score?: number | null
          design_preferences?: Json | null
          favorite_celebration?: string | null
          first_met_at?: string | null
          frustration_count?: number | null
          frustration_indicators?: Json | null
          frustration_sensitivity?: number | null
          growth_velocity?: number | null
          id?: string
          improvement_areas?: Json | null
          interaction_count?: number | null
          interaction_milestones?: Json | null
          last_frustration_detected_at?: string | null
          last_topics?: Json | null
          learning_preferences?: Json | null
          learning_style?: string | null
          mentorship_level?: string | null
          mood_history?: Json | null
          nickname?: string | null
          preferred_frameworks?: Json | null
          preferred_greeting_style?: string | null
          preferred_response_mode?: string | null
          preferred_template_categories?: string[] | null
          preferred_tone?: string | null
          preferred_ui_libraries?: Json | null
          project_count?: number | null
          relationship_stage?: string | null
          response_length_preference?: string | null
          revenue_goals?: Json | null
          strengths?: Json | null
          successful_completions?: number | null
          successful_patterns?: Json | null
          suggested_challenges?: Json | null
          total_hours_together?: number | null
          total_projects_together?: number | null
          total_successful_completions?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_integrations: {
        Row: {
          connected_at: string | null
          created_at: string | null
          encrypted_token: string | null
          expires_at: string | null
          id: string
          integration_type: string
          is_active: boolean | null
          token_metadata: Json | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          connected_at?: string | null
          created_at?: string | null
          encrypted_token?: string | null
          expires_at?: string | null
          id?: string
          integration_type: string
          is_active?: boolean | null
          token_metadata?: Json | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          connected_at?: string | null
          created_at?: string | null
          encrypted_token?: string | null
          expires_at?: string | null
          id?: string
          integration_type?: string
          is_active?: boolean | null
          token_metadata?: Json | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_plugins: {
        Row: {
          id: string
          installed_at: string | null
          is_active: boolean | null
          plugin_id: string
          settings: Json | null
          user_id: string
        }
        Insert: {
          id?: string
          installed_at?: string | null
          is_active?: boolean | null
          plugin_id: string
          settings?: Json | null
          user_id: string
        }
        Update: {
          id?: string
          installed_at?: string | null
          is_active?: boolean | null
          plugin_id?: string
          settings?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_plugins_plugin_id_fkey"
            columns: ["plugin_id"]
            isOneToOne: false
            referencedRelation: "plugins"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_tutorial_progress: {
        Row: {
          completed_at: string | null
          created_at: string | null
          current_step: number | null
          id: string
          tutorial_id: string | null
          user_id: string
          xp_claimed: boolean | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          current_step?: number | null
          id?: string
          tutorial_id?: string | null
          user_id: string
          xp_claimed?: boolean | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          current_step?: number | null
          id?: string
          tutorial_id?: string | null
          user_id?: string
          xp_claimed?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "user_tutorial_progress_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorials"
            referencedColumns: ["id"]
          },
        ]
      }
      visual_quality_evaluations: {
        Row: {
          awwwards_ready: boolean | null
          color_score: Json | null
          comparison_sites: string[] | null
          created_at: string
          evaluator_agent_id: string
          feedback_agreement: boolean | null
          grade: string | null
          id: string
          improvements: string[] | null
          layout_score: Json | null
          media_score: Json | null
          overall_score: number | null
          polish_score: Json | null
          project_id: string | null
          project_url: string
          quick_wins: string[] | null
          screenshot_urls: string[] | null
          strengths: string[] | null
          trend_alignment: number | null
          typography_score: Json | null
          updated_at: string
          user_feedback: Json | null
          ux_score: Json | null
          viewport_tested: string | null
        }
        Insert: {
          awwwards_ready?: boolean | null
          color_score?: Json | null
          comparison_sites?: string[] | null
          created_at?: string
          evaluator_agent_id: string
          feedback_agreement?: boolean | null
          grade?: string | null
          id?: string
          improvements?: string[] | null
          layout_score?: Json | null
          media_score?: Json | null
          overall_score?: number | null
          polish_score?: Json | null
          project_id?: string | null
          project_url: string
          quick_wins?: string[] | null
          screenshot_urls?: string[] | null
          strengths?: string[] | null
          trend_alignment?: number | null
          typography_score?: Json | null
          updated_at?: string
          user_feedback?: Json | null
          ux_score?: Json | null
          viewport_tested?: string | null
        }
        Update: {
          awwwards_ready?: boolean | null
          color_score?: Json | null
          comparison_sites?: string[] | null
          created_at?: string
          evaluator_agent_id?: string
          feedback_agreement?: boolean | null
          grade?: string | null
          id?: string
          improvements?: string[] | null
          layout_score?: Json | null
          media_score?: Json | null
          overall_score?: number | null
          polish_score?: Json | null
          project_id?: string | null
          project_url?: string
          quick_wins?: string[] | null
          screenshot_urls?: string[] | null
          strengths?: string[] | null
          trend_alignment?: number | null
          typography_score?: Json | null
          updated_at?: string
          user_feedback?: Json | null
          ux_score?: Json | null
          viewport_tested?: string | null
        }
        Relationships: []
      }
      webhook_configs: {
        Row: {
          created_at: string | null
          events: string[] | null
          failure_count: number | null
          id: string
          is_active: boolean | null
          last_triggered_at: string | null
          name: string
          secret_hash: string | null
          updated_at: string | null
          url: string
        }
        Insert: {
          created_at?: string | null
          events?: string[] | null
          failure_count?: number | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          name: string
          secret_hash?: string | null
          updated_at?: string | null
          url: string
        }
        Update: {
          created_at?: string | null
          events?: string[] | null
          failure_count?: number | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          name?: string
          secret_hash?: string | null
          updated_at?: string | null
          url?: string
        }
        Relationships: []
      }
      whitelabel_configs: {
        Row: {
          brand_name: string
          created_at: string | null
          custom_domain: string | null
          custom_footer: string | null
          custom_support_email: string | null
          custom_support_url: string | null
          domain_verified: boolean | null
          enable_billing: boolean | null
          favicon_url: string | null
          hide_powered_by: boolean | null
          id: string
          is_active: boolean | null
          logo_url: string | null
          max_projects: number | null
          max_users: number | null
          owner_id: string
          primary_color: string | null
          secondary_color: string | null
          ssl_enabled: boolean | null
          stripe_account_id: string | null
        }
        Insert: {
          brand_name: string
          created_at?: string | null
          custom_domain?: string | null
          custom_footer?: string | null
          custom_support_email?: string | null
          custom_support_url?: string | null
          domain_verified?: boolean | null
          enable_billing?: boolean | null
          favicon_url?: string | null
          hide_powered_by?: boolean | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          max_projects?: number | null
          max_users?: number | null
          owner_id: string
          primary_color?: string | null
          secondary_color?: string | null
          ssl_enabled?: boolean | null
          stripe_account_id?: string | null
        }
        Update: {
          brand_name?: string
          created_at?: string | null
          custom_domain?: string | null
          custom_footer?: string | null
          custom_support_email?: string | null
          custom_support_url?: string | null
          domain_verified?: boolean | null
          enable_billing?: boolean | null
          favicon_url?: string | null
          hide_powered_by?: boolean | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          max_projects?: number | null
          max_users?: number | null
          owner_id?: string
          primary_color?: string | null
          secondary_color?: string | null
          ssl_enabled?: boolean | null
          stripe_account_id?: string | null
        }
        Relationships: []
      }
      whitelabel_users: {
        Row: {
          created_at: string | null
          id: string
          role: string | null
          user_id: string
          whitelabel_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role?: string | null
          user_id: string
          whitelabel_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: string | null
          user_id?: string
          whitelabel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whitelabel_users_whitelabel_id_fkey"
            columns: ["whitelabel_id"]
            isOneToOne: false
            referencedRelation: "whitelabel_configs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whitelabel_users_whitelabel_id_fkey"
            columns: ["whitelabel_id"]
            isOneToOne: false
            referencedRelation: "whitelabel_configs_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          accepted_at: string | null
          id: string
          invited_at: string | null
          invited_by: string | null
          role: string | null
          user_id: string
          workspace_id: string
        }
        Insert: {
          accepted_at?: string | null
          id?: string
          invited_at?: string | null
          invited_by?: string | null
          role?: string | null
          user_id: string
          workspace_id: string
        }
        Update: {
          accepted_at?: string | null
          id?: string
          invited_at?: string | null
          invited_by?: string | null
          role?: string | null
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          description: string | null
          id: string
          name: string
          owner_id: string
          settings: Json | null
          slug: string
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          owner_id: string
          settings?: Json | null
          slug: string
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          owner_id?: string
          settings?: Json | null
          slug?: string
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      agent_usage_daily: {
        Row: {
          agent_id: string | null
          agent_type: string | null
          avg_exec_time_ms: number | null
          error_count: number | null
          models_used: string[] | null
          total_bandwidth: number | null
          total_exec_time_ms: number | null
          total_invocations: number | null
          total_tokens_in: number | null
          total_tokens_out: number | null
          usage_date: string | null
        }
        Relationships: []
      }
      builder_leaderboard: {
        Row: {
          avatar_url: string | null
          avg_score: number | null
          builder_name: string | null
          last_showcase_at: string | null
          showcase_count: number | null
          total_upvotes: number | null
          total_views: number | null
          user_id: string | null
        }
        Relationships: []
      }
      marketplace_listings_public: {
        Row: {
          category: string | null
          created_at: string | null
          css_content: string | null
          description: string | null
          downloads_count: number | null
          html_content: string | null
          id: string | null
          is_approved: boolean | null
          is_featured: boolean | null
          is_free: boolean | null
          js_content: string | null
          long_description: string | null
          name: string | null
          preview_images: string[] | null
          price_cents: number | null
          rating: number | null
          reviews_count: number | null
          tags: string[] | null
          thumbnail_url: string | null
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          css_content?: string | null
          description?: string | null
          downloads_count?: number | null
          html_content?: string | null
          id?: string | null
          is_approved?: boolean | null
          is_featured?: boolean | null
          is_free?: boolean | null
          js_content?: string | null
          long_description?: string | null
          name?: string | null
          preview_images?: string[] | null
          price_cents?: number | null
          rating?: number | null
          reviews_count?: number | null
          tags?: string[] | null
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          css_content?: string | null
          description?: string | null
          downloads_count?: number | null
          html_content?: string | null
          id?: string | null
          is_approved?: boolean | null
          is_featured?: boolean | null
          is_free?: boolean | null
          js_content?: string | null
          long_description?: string | null
          name?: string | null
          preview_images?: string[] | null
          price_cents?: number | null
          rating?: number | null
          reviews_count?: number | null
          tags?: string[] | null
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles_public: {
        Row: {
          avatar_url: string | null
          badges: string[] | null
          display_name: string | null
          id: string | null
          level: number | null
          skill_level: string | null
          user_id: string | null
          xp_points: number | null
        }
        Insert: {
          avatar_url?: string | null
          badges?: string[] | null
          display_name?: string | null
          id?: string | null
          level?: number | null
          skill_level?: string | null
          user_id?: string | null
          xp_points?: number | null
        }
        Update: {
          avatar_url?: string | null
          badges?: string[] | null
          display_name?: string | null
          id?: string | null
          level?: number | null
          skill_level?: string | null
          user_id?: string | null
          xp_points?: number | null
        }
        Relationships: []
      }
      projects_public: {
        Row: {
          created_at: string | null
          css_content: string | null
          description: string | null
          hide_branding: boolean | null
          html_content: string | null
          id: string | null
          is_published: boolean | null
          js_content: string | null
          published_at: string | null
          published_url: string | null
          site_name: string | null
          title: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          css_content?: string | null
          description?: string | null
          hide_branding?: boolean | null
          html_content?: string | null
          id?: string | null
          is_published?: boolean | null
          js_content?: string | null
          published_at?: string | null
          published_url?: string | null
          site_name?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          css_content?: string | null
          description?: string | null
          hide_branding?: boolean | null
          html_content?: string | null
          id?: string | null
          is_published?: boolean | null
          js_content?: string | null
          published_at?: string | null
          published_url?: string | null
          site_name?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      store_orders_customer: {
        Row: {
          created_at: string | null
          currency: string | null
          id: string | null
          items: Json | null
          status: string | null
          total_cents: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          currency?: string | null
          id?: string | null
          items?: Json | null
          status?: string | null
          total_cents?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          currency?: string | null
          id?: string | null
          items?: Json | null
          status?: string | null
          total_cents?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      whitelabel_configs_safe: {
        Row: {
          brand_name: string | null
          created_at: string | null
          custom_domain: string | null
          custom_footer: string | null
          custom_support_email: string | null
          custom_support_url: string | null
          domain_verified: boolean | null
          enable_billing: boolean | null
          favicon_url: string | null
          hide_powered_by: boolean | null
          id: string | null
          is_active: boolean | null
          logo_url: string | null
          max_projects: number | null
          max_users: number | null
          owner_id: string | null
          primary_color: string | null
          secondary_color: string | null
          ssl_enabled: boolean | null
          stripe_account_id: string | null
        }
        Insert: {
          brand_name?: string | null
          created_at?: string | null
          custom_domain?: string | null
          custom_footer?: string | null
          custom_support_email?: string | null
          custom_support_url?: string | null
          domain_verified?: boolean | null
          enable_billing?: boolean | null
          favicon_url?: string | null
          hide_powered_by?: boolean | null
          id?: string | null
          is_active?: boolean | null
          logo_url?: string | null
          max_projects?: number | null
          max_users?: number | null
          owner_id?: string | null
          primary_color?: string | null
          secondary_color?: string | null
          ssl_enabled?: boolean | null
          stripe_account_id?: never
        }
        Update: {
          brand_name?: string | null
          created_at?: string | null
          custom_domain?: string | null
          custom_footer?: string | null
          custom_support_email?: string | null
          custom_support_url?: string | null
          domain_verified?: boolean | null
          enable_billing?: boolean | null
          favicon_url?: string | null
          hide_powered_by?: boolean | null
          id?: string | null
          is_active?: boolean | null
          logo_url?: string | null
          max_projects?: number | null
          max_users?: number | null
          owner_id?: string | null
          primary_color?: string | null
          secondary_color?: string | null
          ssl_enabled?: boolean | null
          stripe_account_id?: never
        }
        Relationships: []
      }
    }
    Functions: {
      add_credits: {
        Args: {
          p_amount: number
          p_description?: string
          p_metadata?: Json
          p_type: string
          p_user_id: string
        }
        Returns: boolean
      }
      admin_update_profile_sensitive: {
        Args: {
          p_credits_balance?: number
          p_credits_rollover?: number
          p_is_lifetime_subscription?: boolean
          p_subscription_expires_at?: string
          p_subscription_tier?: string
          p_user_id: string
        }
        Returns: boolean
      }
      calculate_evolution_readiness: {
        Args: { _agent_id: string }
        Returns: Json
      }
      calculate_next_scan_time: {
        Args: {
          frequency: string
          tier: Database["public"]["Enums"]["protection_tier"]
        }
        Returns: string
      }
      calculate_review_session_score: {
        Args: { p_session_id: string }
        Returns: Json
      }
      can_run_synthetics: {
        Args: { p_project_id: string; p_user_id: string }
        Returns: boolean
      }
      check_godmode_limit: { Args: { p_user_id: string }; Returns: boolean }
      check_jade_evolution: { Args: never; Returns: Json }
      check_rate_limit: {
        Args: {
          p_endpoint: string
          p_identifier: string
          p_max_requests?: number
          p_window_seconds?: number
        }
        Returns: Json
      }
      check_scraping_rate_limit: {
        Args: {
          p_domain: string
          p_max_per_day?: number
          p_max_per_hour?: number
          p_user_id: string
        }
        Returns: Json
      }
      claim_daily_bonus: { Args: { p_user_id: string }; Returns: number }
      cleanup_inactive_sessions: { Args: never; Returns: undefined }
      cleanup_old_api_attempts: { Args: never; Returns: undefined }
      cleanup_old_device_messages: { Args: never; Returns: undefined }
      cleanup_stale_sessions: { Args: never; Returns: undefined }
      consume_credits: {
        Args: {
          p_amount: number
          p_description?: string
          p_metadata?: Json
          p_user_id: string
        }
        Returns: boolean
      }
      count_monthly_mod_actions: { Args: { _user_id: string }; Returns: number }
      create_system_alert: {
        Args: {
          p_alert_type: string
          p_details?: Json
          p_message: string
          p_severity: string
        }
        Returns: string
      }
      evolve_agent: {
        Args: { _agent_id: string; _force?: boolean }
        Returns: Json
      }
      get_admin_synthetic_stats: { Args: never; Returns: Json }
      get_all_project_tests: {
        Args: { limit_count?: number; offset_count?: number }
        Returns: {
          completed_at: string
          created_at: string
          final_score: number
          findings_count: number
          project_id: string
          project_owner_id: string
          project_title: string
          run_id: string
          status: string
        }[]
      }
      get_badge_type_for_tier:
        | {
            Args: { tier: Database["public"]["Enums"]["protection_tier"] }
            Returns: string
          }
        | { Args: { tier_name: string }; Returns: string }
      get_grok_ethics_status: { Args: { p_session_id?: string }; Returns: Json }
      get_grok_evolution_stats: {
        Args: never
        Returns: {
          current_version: string
          last_evolution_at: string
          patterns_deprecated: number
          patterns_promoted: number
          total_evolutions: number
          web_trends_integrated: number
        }[]
      }
      get_integration_token: {
        Args: { p_integration_type: string }
        Returns: string
      }
      get_moderator_tier: { Args: { _user_id: string }; Returns: number }
      get_project_branding_info: {
        Args: { project_id: string }
        Returns: {
          can_hide_branding: boolean
          hide_branding: boolean
        }[]
      }
      get_session_limit:
        | { Args: never; Returns: number }
        | {
            Args: { _user_id: string }
            Returns: {
              max_sessions: number
              warn_on_exceed: boolean
            }[]
          }
      get_synthetic_run_stats: {
        Args: { p_project_id: string }
        Returns: {
          avg_score: number
          completed_runs: number
          critical_findings: number
          total_findings: number
          total_runs: number
        }[]
      }
      get_tester_bug_stats: {
        Args: { _cohort_id?: string; _user_id: string }
        Returns: {
          acceptance_rate: number
          confirmed_reports: number
          pending_reports: number
          total_credits_earned: number
          total_reports: number
          total_xp_earned: number
        }[]
      }
      get_user_role_details: {
        Args: { _user_id: string }
        Returns: {
          assigned_at: string
          cohort_id: string
          expires_at: string
          role: Database["public"]["Enums"]["app_role"]
          status: string
          tier_level: number
        }[]
      }
      has_elevated_role: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_entity_blocked: {
        Args: {
          p_entity_type: Database["public"]["Enums"]["blocked_entity_type"]
          p_entity_value: string
        }
        Returns: boolean
      }
      is_workspace_member: {
        Args: { p_user_id: string; p_workspace_id: string }
        Returns: boolean
      }
      is_workspace_owner: {
        Args: { p_user_id: string; p_workspace_id: string }
        Returns: boolean
      }
      list_changes: {
        Args: never
        Returns: {
          change_type: string
          created_at: string
          id: string
        }[]
      }
      log_audit: {
        Args: {
          p_action: string
          p_actor_id?: string
          p_actor_ip?: string
          p_actor_role?: string
          p_changes?: Json
          p_metadata?: Json
          p_resource_id?: string
          p_resource_type?: string
        }
        Returns: string
      }
      process_referral: {
        Args: { p_referral_code: string; p_referred_user_id: string }
        Returns: number
      }
      query_grok_memory: {
        Args: {
          min_importance?: number
          result_limit?: number
          search_category?: string
          search_key?: string
        }
        Returns: {
          accessed_count: number | null
          category: string
          created_at: string | null
          id: string
          importance: number | null
          is_active: boolean | null
          key: string
          last_accessed_at: string | null
          source: string | null
          updated_at: string | null
          value: Json
          version: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "grok_memory"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      recalculate_credit_balances: { Args: never; Returns: number }
      record_solution_outcome: {
        Args: { p_attempt_id: string; p_feedback?: string; p_worked: boolean }
        Returns: undefined
      }
      repair_orphaned_records: { Args: never; Returns: number }
      reset_login_attempts: { Args: { p_user_id: string }; Returns: undefined }
      reset_stuck_deployments: { Args: never; Returns: number }
      search_chat_history: {
        Args: { p_limit?: number; p_query: string; p_user_id: string }
        Returns: {
          content: string
          created_at: string
          message_id: string
          relevance: number
          role: string
          session_id: string
          session_title: string
        }[]
      }
      search_solutions: {
        Args: {
          category_filter?: string
          result_limit?: number
          search_query: string
        }
        Returns: {
          affected_files: string[]
          failure_count: number
          id: string
          problem_category: string
          problem_description: string
          relevance_score: number
          solution_code: string
          solution_explanation: string
          success_count: number
        }[]
      }
      track_failed_login: {
        Args: { p_ip: string; p_user_id: string }
        Returns: undefined
      }
      update_api_key_usage: { Args: { p_key_hash: string }; Returns: undefined }
      update_user_profile: {
        Args: {
          p_animations_enabled?: boolean
          p_avatar_url?: string
          p_display_name?: string
          p_preferred_language?: string
          p_skill_level?: string
          p_sounds_enabled?: boolean
          p_theme?: string
          p_user_id: string
        }
        Returns: boolean
      }
      upsert_cloud_usage: {
        Args: {
          p_bandwidth_bytes?: number
          p_build_minutes?: number
          p_edge_function_calls?: number
          p_period_end: string
          p_period_start: string
          p_storage_bytes?: number
          p_user_id: string
        }
        Returns: undefined
      }
      vacuum_stale_sessions: { Args: never; Returns: number }
      validate_api_key: {
        Args: { p_key_hash: string }
        Returns: {
          key_name: string
          permissions: Json
          user_id: string
        }[]
      }
      validate_site_name: { Args: { name: string }; Returns: boolean }
    }
    Enums: {
      admin_project_status:
        | "draft"
        | "building"
        | "review"
        | "live"
        | "archived"
      admin_project_type:
        | "site"
        | "component"
        | "experiment"
        | "template"
        | "campaign"
      app_role: "admin" | "moderator" | "user" | "tester"
      blocked_entity_type: "ip" | "user"
      deploy_target: "r2" | "supabase_storage" | "self_host" | "custom_domain"
      evolution_stage:
        | "tester_novice"
        | "tester_advanced"
        | "tester_expert"
        | "moderator_candidate"
        | "moderator_active"
        | "moderator_senior"
        | "guardian_elite"
      healing_action_status:
        | "pending"
        | "running"
        | "success"
        | "failed"
        | "skipped"
      knowledge_type:
        | "pattern"
        | "edge_case"
        | "false_positive"
        | "technique"
        | "specialization"
        | "bug_signature"
      memory_entry_type:
        | "observation"
        | "decision"
        | "user_feedback"
        | "milestone"
        | "issue"
        | "idea"
        | "design_choice"
        | "rejection"
      protection_event_type:
        | "threat_detected"
        | "threat_blocked"
        | "healing_executed"
        | "scan_completed"
        | "config_changed"
        | "subscription_changed"
      protection_tier: "shield" | "guardian" | "sentinel" | "fortress"
      scan_status: "running" | "completed" | "failed"
      security_event_type:
        | "brute_force"
        | "mass_change"
        | "access_violation"
        | "suspicious_pattern"
        | "scan_result"
        | "auth_anomaly"
        | "rls_violation"
      security_severity: "low" | "medium" | "high" | "critical"
      subscription_tier: "free" | "pro" | "enterprise"
      synthetic_access_level: "none" | "authenticated" | "elevated" | "admin"
      synthetic_agent_persona:
        | "visitor"
        | "basic"
        | "power"
        | "admin"
        | "chaos"
        | "mobile"
        | "creative"
        | "quality_director"
        | "basic_user_cautious"
        | "basic_user_curious"
        | "basic_user_impatient"
        | "power_user_efficient"
        | "power_user_thorough"
        | "power_user_critical"
        | "visitor_scanner"
        | "visitor_shopper"
        | "visitor_privacy"
        | "admin_bulk"
        | "admin_security"
        | "admin_data"
        | "mobile_touch"
        | "mobile_offline"
        | "mobile_lowband"
        | "chaos_fuzzer"
        | "chaos_clicker"
        | "chaos_navigator"
        | "hermes"
        | "sage"
        | "atlas"
        | "phoenix"
        | "echo"
        | "tempo"
        | "lumen"
        | "catalyst"
      synthetic_finding_severity:
        | "critical"
        | "high"
        | "medium"
        | "low"
        | "info"
      synthetic_finding_status:
        | "open"
        | "confirmed"
        | "fixed"
        | "wontfix"
        | "duplicate"
      synthetic_finding_type:
        | "bug"
        | "performance"
        | "accessibility"
        | "ux"
        | "security"
        | "seo"
      synthetic_run_status:
        | "pending"
        | "running"
        | "completed"
        | "failed"
        | "cancelled"
      synthetic_session_status: "active" | "completed" | "crashed" | "timeout"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      admin_project_status: ["draft", "building", "review", "live", "archived"],
      admin_project_type: [
        "site",
        "component",
        "experiment",
        "template",
        "campaign",
      ],
      app_role: ["admin", "moderator", "user", "tester"],
      blocked_entity_type: ["ip", "user"],
      deploy_target: ["r2", "supabase_storage", "self_host", "custom_domain"],
      evolution_stage: [
        "tester_novice",
        "tester_advanced",
        "tester_expert",
        "moderator_candidate",
        "moderator_active",
        "moderator_senior",
        "guardian_elite",
      ],
      healing_action_status: [
        "pending",
        "running",
        "success",
        "failed",
        "skipped",
      ],
      knowledge_type: [
        "pattern",
        "edge_case",
        "false_positive",
        "technique",
        "specialization",
        "bug_signature",
      ],
      memory_entry_type: [
        "observation",
        "decision",
        "user_feedback",
        "milestone",
        "issue",
        "idea",
        "design_choice",
        "rejection",
      ],
      protection_event_type: [
        "threat_detected",
        "threat_blocked",
        "healing_executed",
        "scan_completed",
        "config_changed",
        "subscription_changed",
      ],
      protection_tier: ["shield", "guardian", "sentinel", "fortress"],
      scan_status: ["running", "completed", "failed"],
      security_event_type: [
        "brute_force",
        "mass_change",
        "access_violation",
        "suspicious_pattern",
        "scan_result",
        "auth_anomaly",
        "rls_violation",
      ],
      security_severity: ["low", "medium", "high", "critical"],
      subscription_tier: ["free", "pro", "enterprise"],
      synthetic_access_level: ["none", "authenticated", "elevated", "admin"],
      synthetic_agent_persona: [
        "visitor",
        "basic",
        "power",
        "admin",
        "chaos",
        "mobile",
        "creative",
        "quality_director",
        "basic_user_cautious",
        "basic_user_curious",
        "basic_user_impatient",
        "power_user_efficient",
        "power_user_thorough",
        "power_user_critical",
        "visitor_scanner",
        "visitor_shopper",
        "visitor_privacy",
        "admin_bulk",
        "admin_security",
        "admin_data",
        "mobile_touch",
        "mobile_offline",
        "mobile_lowband",
        "chaos_fuzzer",
        "chaos_clicker",
        "chaos_navigator",
        "hermes",
        "sage",
        "atlas",
        "phoenix",
        "echo",
        "tempo",
        "lumen",
        "catalyst",
      ],
      synthetic_finding_severity: ["critical", "high", "medium", "low", "info"],
      synthetic_finding_status: [
        "open",
        "confirmed",
        "fixed",
        "wontfix",
        "duplicate",
      ],
      synthetic_finding_type: [
        "bug",
        "performance",
        "accessibility",
        "ux",
        "security",
        "seo",
      ],
      synthetic_run_status: [
        "pending",
        "running",
        "completed",
        "failed",
        "cancelled",
      ],
      synthetic_session_status: ["active", "completed", "crashed", "timeout"],
    },
  },
} as const

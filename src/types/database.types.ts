export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          role: "staff" | "pokenauta";
          avatar_url: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          username: string;
          role?: "staff" | "pokenauta";
          avatar_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          role?: "staff" | "pokenauta";
          avatar_url?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      anuncios: {
        Row: {
          id: string;
          tag: string;
          icon_name: string;
          date: string;
          title: string;
          body: string;
          pinned: boolean;
          link: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tag: string;
          icon_name: string;
          date: string;
          title: string;
          body: string;
          pinned?: boolean;
          link?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tag?: string;
          icon_name?: string;
          date?: string;
          title?: string;
          body?: string;
          pinned?: boolean;
          link?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      tournaments: {
        Row: {
          id: string;
          volume: string;
          game: string;
          champion_sector: string | null;
          status: "completed" | "ongoing" | "upcoming";
          created_at: string;
        };
        Insert: {
          id?: string;
          volume: string;
          game: string;
          champion_sector?: string | null;
          status?: "completed" | "ongoing" | "upcoming";
          created_at?: string;
        };
        Update: {
          id?: string;
          volume?: string;
          game?: string;
          champion_sector?: string | null;
          status?: "completed" | "ongoing" | "upcoming";
        };
        Relationships: [];
      };
      eventos: {
        Row: {
          id: string;
          date: string;
          title: string;
          details: string;
          players: number;
          status: "upcoming" | "active" | "done";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          date: string;
          title: string;
          details: string;
          players?: number;
          status?: "upcoming" | "active" | "done";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          date?: string;
          title?: string;
          details?: string;
          players?: number;
          status?: "upcoming" | "active" | "done";
          updated_at?: string;
        };
        Relationships: [];
      };
      sectors: {
        Row: {
          id: string;
          tournament_id: string;
          name: string;
          color: string;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          name: string;
          color?: string;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tournament_id?: string;
          name?: string;
          color?: string;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "sectors_tournament_id_fkey";
            columns: ["tournament_id"];
            isOneToOne: false;
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
        ];
      };
      sector_participants: {
        Row: {
          id: string;
          tournament_id: string;
          sector_id: string;
          profile_id: string | null;
          code: string;
          name: string;
          slot: number;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          sector_id: string;
          profile_id?: string | null;
          code: string;
          name: string;
          slot: number;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tournament_id?: string;
          sector_id?: string;
          profile_id?: string | null;
          code?: string;
          name?: string;
          slot?: number;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "sector_participants_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sector_participants_sector_id_fkey";
            columns: ["sector_id"];
            isOneToOne: false;
            referencedRelation: "sectors";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sector_participants_tournament_id_fkey";
            columns: ["tournament_id"];
            isOneToOne: false;
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
        ];
      };
      sector_standings: {
        Row: {
          id: string;
          sector_id: string;
          points: number;
          updated_at: string;
        };
        Insert: {
          id?: string;
          sector_id: string;
          points?: number;
          updated_at?: string;
        };
        Update: {
          id?: string;
          sector_id?: string;
          points?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sector_standings_sector_id_fkey";
            columns: ["sector_id"];
            isOneToOne: true;
            referencedRelation: "sectors";
            referencedColumns: ["id"];
          },
        ];
      };
      sector_championship_items: {
        Row: {
          id: string;
          tournament_id: string;
          category: "scoring" | "mission" | "collaboration" | "recognition" | "reward";
          title: string;
          description: string | null;
          points: string | null;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          category: "scoring" | "mission" | "collaboration" | "recognition" | "reward";
          title: string;
          description?: string | null;
          points?: string | null;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tournament_id?: string;
          category?: "scoring" | "mission" | "collaboration" | "recognition" | "reward";
          title?: string;
          description?: string | null;
          points?: string | null;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "sector_championship_items_tournament_id_fkey";
            columns: ["tournament_id"];
            isOneToOne: false;
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
        ];
      };
      adventure_stages: {
        Row: {
          id: string;
          tournament_id: string;
          number: number;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          number: number;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tournament_id?: string;
          number?: number;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "adventure_stages_tournament_id_fkey";
            columns: ["tournament_id"];
            isOneToOne: false;
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
        ];
      };
      stage_milestones: {
        Row: {
          id: string;
          stage_id: string;
          name: string;
          level_cap: number;
          order_index: number;
        };
        Insert: {
          id?: string;
          stage_id: string;
          name: string;
          level_cap: number;
          order_index?: number;
        };
        Update: {
          id?: string;
          stage_id?: string;
          name?: string;
          level_cap?: number;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "stage_milestones_stage_id_fkey";
            columns: ["stage_id"];
            isOneToOne: false;
            referencedRelation: "adventure_stages";
            referencedColumns: ["id"];
          },
        ];
      };
      stage_routes: {
        Row: {
          id: string;
          stage_id: string;
          name: string;
          order_index: number;
        };
        Insert: {
          id?: string;
          stage_id: string;
          name: string;
          order_index?: number;
        };
        Update: {
          id?: string;
          stage_id?: string;
          name?: string;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "stage_routes_stage_id_fkey";
            columns: ["stage_id"];
            isOneToOne: false;
            referencedRelation: "adventure_stages";
            referencedColumns: ["id"];
          },
        ];
      };
      playoff_zones: {
        Row: {
          id: string;
          tournament_id: string;
          name: string;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          name: string;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tournament_id?: string;
          name?: string;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "playoff_zones_tournament_id_fkey";
            columns: ["tournament_id"];
            isOneToOne: false;
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
        ];
      };
      rule_groups: {
        Row: {
          id: string;
          tournament_id: string;
          title: string;
          icon_name: "shield" | "swords" | "ban" | "shield-alert" | "sparkles" | "gavel" | "trophy";
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          title: string;
          icon_name?:
            "shield" | "swords" | "ban" | "shield-alert" | "sparkles" | "gavel" | "trophy";
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tournament_id?: string;
          title?: string;
          icon_name?:
            "shield" | "swords" | "ban" | "shield-alert" | "sparkles" | "gavel" | "trophy";
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "rule_groups_tournament_id_fkey";
            columns: ["tournament_id"];
            isOneToOne: false;
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
        ];
      };
      rules: {
        Row: {
          id: string;
          group_id: string;
          body: string;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          body: string;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          body?: string;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "rules_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "rule_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      combat_rule_groups: {
        Row: {
          id: string;
          tournament_id: string;
          title: string;
          icon_name: "swords" | "shield" | "gauge" | "sparkles" | "gavel";
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          title: string;
          icon_name?: "swords" | "shield" | "gauge" | "sparkles" | "gavel";
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tournament_id?: string;
          title?: string;
          icon_name?: "swords" | "shield" | "gauge" | "sparkles" | "gavel";
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "combat_rule_groups_tournament_id_fkey";
            columns: ["tournament_id"];
            isOneToOne: false;
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
        ];
      };
      combat_rules: {
        Row: {
          id: string;
          group_id: string;
          body: string;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          body: string;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          body?: string;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "combat_rules_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "combat_rule_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      combat_reward_groups: {
        Row: {
          id: string;
          tournament_id: string;
          title: string;
          icon_name: "trophy" | "skull" | "shield-check";
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          title: string;
          icon_name?: "trophy" | "skull" | "shield-check";
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tournament_id?: string;
          title?: string;
          icon_name?: "trophy" | "skull" | "shield-check";
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "combat_reward_groups_tournament_id_fkey";
            columns: ["tournament_id"];
            isOneToOne: false;
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
        ];
      };
      combat_rewards: {
        Row: {
          id: string;
          group_id: string;
          body: string;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          body: string;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          body?: string;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "combat_rewards_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "combat_reward_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      combat_roulette_items: {
        Row: {
          id: string;
          tournament_id: string;
          body: string;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          body: string;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tournament_id?: string;
          body?: string;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "combat_roulette_items_tournament_id_fkey";
            columns: ["tournament_id"];
            isOneToOne: false;
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
        ];
      };
      combat_settings: {
        Row: {
          tournament_id: string;
          absence_reward_note: string;
          updated_at: string;
        };
        Insert: {
          tournament_id: string;
          absence_reward_note: string;
          updated_at?: string;
        };
        Update: {
          tournament_id?: string;
          absence_reward_note?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "combat_settings_tournament_id_fkey";
            columns: ["tournament_id"];
            isOneToOne: true;
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
        ];
      };
      hall_of_fame: {
        Row: {
          id: string;
          tournament_id: string;
          volume: string;
          game: string;
          champion_handle: string;
          runner_up_handle: string | null;
          players_count: number;
          avatar_seed: string | null;
          avatar_url: string | null;
          logo_src: string | null;
          order_index: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          volume: string;
          game: string;
          champion_handle: string;
          runner_up_handle?: string | null;
          players_count?: number;
          avatar_seed?: string | null;
          avatar_url?: string | null;
          logo_src?: string | null;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tournament_id?: string;
          volume?: string;
          game?: string;
          champion_handle?: string;
          runner_up_handle?: string | null;
          players_count?: number;
          avatar_seed?: string | null;
          avatar_url?: string | null;
          logo_src?: string | null;
          order_index?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "hall_of_fame_tournament_id_fkey";
            columns: ["tournament_id"];
            isOneToOne: true;
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
        ];
      };
      champion_teams: {
        Row: {
          id: string;
          hall_of_fame_id: string;
          owner: "champion" | "runner_up";
          label: string;
          paste_url: string | null;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          hall_of_fame_id: string;
          owner: "champion" | "runner_up";
          label: string;
          paste_url?: string | null;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          hall_of_fame_id?: string;
          owner?: "champion" | "runner_up";
          label?: string;
          paste_url?: string | null;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "champion_teams_hall_of_fame_id_fkey";
            columns: ["hall_of_fame_id"];
            isOneToOne: false;
            referencedRelation: "hall_of_fame";
            referencedColumns: ["id"];
          },
        ];
      };
      team_members: {
        Row: {
          id: string;
          champion_team_id: string;
          pokedex_id: number | null;
          nickname: string;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          champion_team_id: string;
          pokedex_id?: number | null;
          nickname: string;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          champion_team_id?: string;
          pokedex_id?: number | null;
          nickname?: string;
          order_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "team_members_champion_team_id_fkey";
            columns: ["champion_team_id"];
            isOneToOne: false;
            referencedRelation: "champion_teams";
            referencedColumns: ["id"];
          },
        ];
      };
      artworks: {
        Row: {
          id: string;
          title: string;
          artist: string;
          image_url: string | null;
          gradient: string | null;
          tall: boolean;
          likes: number;
          order_index: number;
          approved: boolean;
          submitted_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          artist: string;
          image_url?: string | null;
          gradient?: string | null;
          tall?: boolean;
          likes?: number;
          order_index?: number;
          approved?: boolean;
          submitted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          artist?: string;
          image_url?: string | null;
          gradient?: string | null;
          tall?: boolean;
          likes?: number;
          order_index?: number;
          approved?: boolean;
          submitted_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      save_hall_of_fame_entry: {
        Args: {
          p_id: string | null;
          p_tournament_id: string;
          p_champion_handle: string;
          p_runner_up_handle: string | null;
          p_players_count: number;
          p_avatar_seed: string | null;
          p_avatar_url: string | null;
          p_logo_src: string | null;
          p_teams: Json;
        };
        Returns: string;
      };
      list_sector_profiles: {
        Args: Record<string, never>;
        Returns: {
          id: string;
          username: string;
        }[];
      };
    };
    Enums: {
      user_role: "staff" | "pokenauta";
    };
  };
}

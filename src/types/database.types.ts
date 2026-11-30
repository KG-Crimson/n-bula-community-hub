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
          is_champion: boolean;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          name: string;
          is_champion?: boolean;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tournament_id?: string;
          name?: string;
          is_champion?: boolean;
          order_index?: number;
        };
        Relationships: [];
      };
      sector_participants: {
        Row: {
          id: string;
          sector_id: string;
          code: string;
          name: string;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          sector_id: string;
          code: string;
          name: string;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          sector_id?: string;
          code?: string;
          name?: string;
          order_index?: number;
        };
        Relationships: [];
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
    };
    Enums: {
      user_role: "staff" | "pokenauta";
    };
  };
}

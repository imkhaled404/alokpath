export type AgeGroup = "primary" | "junior" | "secondary";
export type StreamType = "general" | "technical" | "english_version";

export interface Grade {
  id: number;
  slug: string;
  name_bn: string;
  short_label: string;
  stream: StreamType;
  age_group: AgeGroup;
  order_index: number;
  accent_color: string;
  book_count: number;
  ready_lessons_count: number;
}

export interface Book {
  id: number;
  grade_id: number;
  grade_slug?: string;
  grade_name_bn?: string;
  age_group?: AgeGroup;
  slug: string;
  title_bn: string;
  subject_bn: string;
  stream: StreamType;
  cover_bg: string;
  cover_accent: string;
  cover_pattern: string;
  description_bn: string;
  chapter_count: number;
  lesson_count: number;
  is_featured: boolean;
}

export interface Chapter {
  id: number;
  book_id: number;
  chapter_number: number;
  title_bn: string;
  summary_bn: string;
  lesson_count?: number;
}

export interface VideoSceneStep {
  title_bn: string;
  duration_sec: number;
  subtitle_bn: string;
  narration_bn: string;
  visual_focus: string;
  highlight_fact: string;
}

export interface VideoSceneData {
  title_bn: string;
  total_duration_label: string;
  scene_type:
    | "plant_cell"
    | "solar_system"
    | "mosquito_immunity"
    | "photosynthesis"
    | "newton_laws"
    | "ohms_law"
    | "water_cycle"
    | "fractions"
    | "atom_bohr"
    | "dna_helix"
    | "prism_optics"
    | "bengali_story"
    | "triangle_geometry"
    | "virus_phage";
  steps: VideoSceneStep[];
}

export interface Model3DHotspot {
  id: string;
  name_bn: string;
  role_bn: string;
  color: string;
}

export interface Model3DData {
  title_bn: string;
  instruction_bn: string;
  model_type:
    | "plant_cell"
    | "solar_system"
    | "atom_bohr"
    | "virus_phage"
    | "dna_helix"
    | "geometric_solids"
    | "prism_optics"
    | "water_molecule";
  hotspots: Model3DHotspot[];
}

export interface ChartPoint {
  label: string;
  value: number;
  unit?: string;
  color?: string;
  note_bn?: string;
}

export interface ChartData {
  title_bn: string;
  subtitle_bn: string;
  chart_type: "bar" | "comparison" | "cycle";
  unit_bn: string;
  points: ChartPoint[];
  takeaway_bn: string;
}

export interface ActivityMatchPair {
  left: string;
  right: string;
}

export interface ActivitySliderConfig {
  param1_label: string;
  param1_unit: string;
  param1_min: number;
  param1_max: number;
  param1_default: number;
  param2_label: string;
  param2_unit: string;
  param2_min: number;
  param2_max: number;
  param2_default: number;
  formula_kind: "ohms_law" | "newton_force" | "photosynthesis" | "fraction_pie" | "triangle_area";
  output_label: string;
  output_unit: string;
  insight_bn: string;
}

export interface ActivityData {
  title_bn: string;
  instruction_bn: string;
  kind: "slider_lab" | "match_pairs";
  slider?: ActivitySliderConfig;
  pairs?: ActivityMatchPair[];
}

export interface McqQuestion {
  id: string;
  question_bn: string;
  options: string[];
  correct_index: number;
  hint_bn: string;
  explanation_bn: string;
}

export interface ShortQuestion {
  id: string;
  question_bn: string;
  hint_bn: string;
  answer_bn: string;
}

export interface CreativeQuestion {
  stem_bn: string;
  parts: {
    label: "ক" | "খ" | "গ" | "ঘ";
    marks: number;
    question_bn: string;
    hint_bn: string;
    answer_bn: string;
  }[];
}

export interface LessonContent {
  summary_bn: string;
  textbook_alignment_bn: string;
  key_points_bn: string[];
  video_scene: VideoSceneData;
  model_3d: Model3DData;
  chart: ChartData;
  activity: ActivityData;
  quizzes: {
    mcq: McqQuestion[];
    short: ShortQuestion[];
    creative: CreativeQuestion;
  };
}

export interface Lesson {
  id: number;
  chapter_id: number;
  lesson_number: number;
  slug: string;
  title_bn: string;
  duration_minutes: number;
  is_free: boolean;
  content: LessonContent;
  book_slug?: string;
  book_title_bn?: string;
  chapter_title_bn?: string;
  chapter_number?: number;
  grade_slug?: string;
  grade_name_bn?: string;
  age_group?: AgeGroup;
}

export interface CommunityVideo {
  id: number;
  lesson_id: number | null;
  lesson_title_bn?: string;
  lesson_slug?: string;
  book_title_bn?: string;
  grade_name_bn?: string;
  series_name_bn?: string | null;
  episode_number?: number;
  video_source?: "youtube" | "upload";
  teacher_institution?: string | null;
  author_name: string;
  author_district: string;
  author_role: string;
  title_bn: string;
  video_url: string;
  script_summary_bn: string;
  duration_label: string;
  tool_used: string;
  status: "pending" | "approved" | "rejected";
  reviewer_note: string | null;
  views_count: number;
  created_at: string;
}

export interface SubscriptionPlan {
  id: number;
  code: string;
  name_bn: string;
  duration_days: number;
  price_bdt: number;
  badge_bn: string | null;
  features_bn: string[];
  is_active: boolean;
}

export interface UserSession {
  id: number;
  user_uid: string;
  name: string;
  phone: string;
  email: string | null;
  role: "student" | "parent" | "teacher" | "admin";
  grade_slug: string | null;
  guardian_name?: string | null;
  institution_name?: string | null;
  plan: string;
  subscription_expires_at: string | null;
  created_at: string;
}

export interface PaymentRecord {
  id: number;
  invoice_no: string;
  user_id: number;
  user_uid?: string;
  user_name?: string;
  user_phone?: string;
  plan_code: string;
  plan_name_bn?: string;
  amount_bdt: number;
  provider: "bkash" | "nagad" | "rocket" | "sslcommerz";
  gateway_mode: string;
  sender_phone: string;
  trx_id: string;
  status: "pending" | "verified" | "rejected";
  billing_period_start?: string | null;
  billing_period_end?: string | null;
  created_at: string;
}

export interface PaymentGateway {
  code: "bkash" | "nagad" | "sslcommerz" | "rocket";
  display_name_bn: string;
  enabled: boolean;
  mode: "sandbox" | "live";
  merchant_number: string | null;
  store_id: string | null;
  app_key: string | null;
  secret_configured: boolean;
  instructions_bn: string;
  sort_order: number;
  updated_at?: string;
}

export interface SecurityAuditLog {
  id: number;
  event_type: string;
  severity: "info" | "warning" | "critical";
  actor_user_id: number | null;
  actor_label: string | null;
  ip_address: string | null;
  user_agent: string | null;
  details_bn: string;
  created_at: string;
}

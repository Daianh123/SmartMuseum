export type TabId = 'overview' | 'vision' | 'ticketing' | 'analytics' | 'graphrag';

export interface OverviewData {
  title: string;
  kpis: {
    live_visitors: number;
    total_capacity: number;
    occupancy_pct: number;
    active_cameras: number;
    artifacts_digitized: number;
    kg_nodes: number;
    kg_edges: number;
    tickets_issued: number;
    avg_dwell_minutes: number;
  };
  upgrade_comparison: {
    dimension: string;
    basic: string;
    upgraded: string;
  }[];
  architecture_layers: {
    layer: string;
    tech: string;
    role: string;
  }[];
}

export interface Artifact {
  id: string;
  name: string;
  era: string;
  dynasty: string;
  material: string;
  gallery_id: string;
  gallery_name?: string;
  year: string;
  description: string;
  historical_significance: string;
  highlights: string[];
  zone_radius_cm: number;
  avg_dwell_minutes: number;
}

export interface VisionDetection {
  id: string;
  label: string;
  category: 'artifact' | 'visitor' | 'restricted_zone';
  confidence: number;
  bbox: [number, number, number, number];
  artifact_id: string | null;
  distance_cm: number;
  note: string;
  artifact_summary: {
    id: string;
    name: string;
    era: string;
    year: string;
    material: string;
  } | null;
}

export interface VisionAnalysisResponse {
  mode: string;
  scene_id: string;
  camera_name: string;
  location: string;
  lighting_lux: number;
  humidity_pct: number;
  temperature_c: number;
  inference_ms: number;
  fps: number;
  safety_status: 'SAFE' | 'WARNING' | 'ALERT';
  safety_message: string;
  model: string;
  detections: VisionDetection[];
}

export interface SmartSlot {
  id: string;
  label: string;
  period: string;
  capacity: number;
  booked: number;
  remaining: number;
  occupancy_pct: number;
  predicted_crowd_index: number;
  base_price: number;
  dynamic_factor: number;
  pricing_tag: string;
  crowd_level: string;
  unit_price: number;
  wait_minutes: number;
  comfort_score: number;
  ai_recommended: boolean;
}

export interface SlotsResponse {
  visitor_type: string;
  visitor_type_label: string;
  recommended_route: string[];
  slots: SmartSlot[];
}

export interface Booking {
  ticket_code: string;
  visitor_name: string;
  email: string;
  visit_date: string;
  slot_id: string;
  slot_label: string;
  visitor_type: string;
  visitor_type_label: string;
  quantity: number;
  interest: string;
  unit_price: number;
  total_price: number;
  pricing_tag: string;
  recommended_route: string[];
  qr_payload: string;
  checked_in: boolean;
  created_at: string;
  checked_in_at?: string;
}

export interface GalleryRealtime {
  id: string;
  name: string;
  code: string;
  floor: number;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  capacity: number;
  current_occupancy: number;
  occupancy_pct: number;
  avg_dwell_minutes: number;
  engagement_score: number;
  theme: string;
  description: string;
  status: 'OPTIMAL' | 'BUSY' | 'CONGESTED';
  status_label: string;
}

export interface AnalyticsRealtime {
  summary: {
    total_visitors: number;
    total_capacity: number;
    occupancy_pct: number;
    avg_dwell_minutes: number;
    peak_hour: string;
    active_alerts: number;
  };
  galleries: GalleryRealtime[];
  heat_points: {
    x: number;
    y: number;
    intensity: number;
    label: string;
  }[];
  flows: {
    from: string;
    to: string;
    visitors_per_hour: number;
    label: string;
  }[];
  hourly_series: {
    hour: string;
    actual: number | null;
    predicted: number;
    dwell_avg: number;
  }[];
  artifact_engagement: {
    id: string;
    name: string;
    avg_dwell_minutes: number;
    interactions: number;
  }[];
  alerts: {
    id: string;
    severity: string;
    gallery_id: string;
    gallery_name: string;
    occupancy_pct: number;
    message: string;
    recommendation: string;
  }[];
  behavior_insights: {
    title: string;
    metric: string;
    detail: string;
  }[];
}

export interface KGNode {
  id: string;
  label: string;
  type: 'artifact' | 'dynasty' | 'person' | 'event' | 'material' | 'gallery';
  x: number;
  y: number;
  summary: string;
}

export interface KGEdge {
  id: string;
  source: string;
  target: string;
  relation: string;
  fact: string;
}

export interface GraphRagResponse {
  question: string;
  answer: string;
  engine_mode: string;
  intent?: string;
  is_oos?: boolean;
  latency_ms?: number;
  seed_node_ids: string[];
  matched_node_ids: string[];
  traversed_edge_ids: string[];
  triples: {
    id: string;
    source: string;
    relation: string;
    target: string;
    fact: string;
    hop?: number;
  }[];
  suggestions: string[];
}

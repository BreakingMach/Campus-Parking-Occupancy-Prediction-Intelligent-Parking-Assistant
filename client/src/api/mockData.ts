import { ZoneCatalogItem, RecommendationResponse, SystemHealth, ZoneSnapshot, DemoAccount, CampusBlock } from '../types';

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    username: 'admin',
    password: 'DemoPassword123!',
    role: 'admin',
    role_label: 'System Administrator',
    name: 'Estate Director (Admin)',
    home_block: 'Block_1',
    description: 'Full campus oversight, operational overrides, and AI model calibration'
  },
  {
    username: 'warden_central',
    password: 'DemoPassword123!',
    role: 'warden',
    role_label: 'Estate Warden',
    name: 'Security Warden (Operations)',
    home_block: 'Block_34',
    description: 'Ground bay management, traffic dispatching, and saturation mitigation'
  },
  {
    username: 'marshal_gate',
    password: 'DemoPassword123!',
    role: 'guard',
    role_label: 'Traffic Marshal',
    name: 'Gate 1 Marshal',
    home_block: 'LPU_Main_Gate',
    description: 'Ground entry control, barrier management, and on-field bay tagging'
  },
  {
    username: 'faculty_cse',
    password: 'DemoPassword123!',
    role: 'faculty',
    role_label: 'Faculty Member',
    name: 'Prof. S. Sharma (School of CSE)',
    home_block: 'Block_26_CSE',
    description: 'Reserved faculty access, class schedule parking guidance'
  },
  {
    username: 'student_121045',
    password: 'DemoPassword123!',
    role: 'student',
    role_label: 'Campus Student',
    name: 'Aryan Verma (Reg. 12104592)',
    home_block: 'Block_34',
    description: 'Intelligent spot prediction, walking route optimization'
  }
];

export const CAMPUS_BLOCKS: CampusBlock[] = [
  { id: 'Block_1', name: 'Block 1 (Central Administration & VC Office)' },
  { id: 'Block_26_CSE', name: 'Block 26 (School of Computer Science & Engineering)' },
  { id: 'Block_32', name: 'Block 32 (School of Business & Commerce)' },
  { id: 'Block_34', name: 'Block 34 (School of Electronics & Mechanical)' },
  { id: 'Block_38', name: 'Block 38 (Bio-tech, Sciences & Polytechnic)' },
  { id: 'Architecture_Block', name: 'Architecture & Design Studios' },
  { id: 'Law_Block', name: 'School of Law & Social Sciences' },
  { id: 'Uni_Mall', name: 'Uni-Mall & Student Central Services' },
  { id: 'Hospital', name: 'Shri Baldev Raj Mittal Hospital / Health Center' },
  { id: 'Sports_Complex', name: 'Olympic Sports Stadium & Indoor Complex' },
  { id: 'Boys_Hostel_1', name: 'Boys Hostel Precinct (BH 1 - BH 4)' },
  { id: 'Girls_Hostel_1', name: 'Girls Hostel Precinct (GH 1 - GH 3)' }
];

export const MOCK_ZONES: ZoneCatalogItem[] = [
  {
    id: 'ZONE_MAINGATE',
    name: 'LPU Main Gate Parking',
    category: 'Campus Entrance & Transit',
    nearby_landmarks: ['GT Road Entry', 'Security Checkpost', 'Visitor Registration'],
    theoretical_capacity: 260,
    operational_capacity: 240,
    camera_id: 'CAM_MAINGATE_01',
    status: 'AVAILABLE',
    current_count: 142,
    occupancy_rate: 0.59,
    walking_distances_meters: {
      Block_1: 750,
      Block_26_CSE: 650,
      Block_32: 800,
      Block_34: 920,
      Uni_Mall: 600
    }
  },
  {
    id: 'ZONE_BLOCK1',
    name: 'Block 1 Parking Ground',
    category: 'Academic & Administrative Core',
    nearby_landmarks: ['Block 1', 'Sh. Baldevraj Mittal Auditorium', 'VC Secretariat'],
    theoretical_capacity: 150,
    operational_capacity: 140,
    camera_id: 'CAM_BLOCK1_01',
    status: 'FILLING',
    current_count: 118,
    occupancy_rate: 0.84,
    walking_distances_meters: {
      Block_1: 30,
      Block_26_CSE: 280,
      Block_32: 350,
      Block_34: 450,
      Uni_Mall: 420
    }
  },
  {
    id: 'ZONE_BLOCK26',
    name: 'Block 26 (School of CSE) Ground',
    category: 'High-Density Academic Cluster',
    nearby_landmarks: ['School of CSE', 'Robotics Labs', 'Innovation Hub'],
    theoretical_capacity: 270,
    operational_capacity: 250,
    camera_id: 'CAM_BLOCK26_01',
    status: 'FULL',
    current_count: 243,
    occupancy_rate: 0.97,
    walking_distances_meters: {
      Block_1: 280,
      Block_26_CSE: 45,
      Block_32: 120,
      Block_34: 210,
      Uni_Mall: 340
    }
  },
  {
    id: 'ZONE_BLOCK34',
    name: 'Block 34 Engineering Ground',
    category: 'School of Mechanical & Civil',
    nearby_landmarks: ['Block 34', 'Heavy Machinery Workshops', 'Central Canteen'],
    theoretical_capacity: 195,
    operational_capacity: 180,
    camera_id: 'CAM_BLOCK34_01',
    status: 'AVAILABLE',
    current_count: 86,
    occupancy_rate: 0.48,
    walking_distances_meters: {
      Block_1: 450,
      Block_26_CSE: 210,
      Block_32: 180,
      Block_34: 40,
      Uni_Mall: 290
    }
  },
  {
    id: 'ZONE_BLOCK38',
    name: 'Block 38 Sciences Parking',
    category: 'Science, Bio-tech & Research',
    nearby_landmarks: ['Block 38 Labs', 'Botanical Greenhouse', 'Solar Park'],
    theoretical_capacity: 175,
    operational_capacity: 160,
    camera_id: 'CAM_BLOCK38_01',
    status: 'AVAILABLE',
    current_count: 72,
    occupancy_rate: 0.45,
    walking_distances_meters: {
      Block_1: 520,
      Block_26_CSE: 310,
      Block_32: 240,
      Block_34: 160,
      Uni_Mall: 380
    }
  },
  {
    id: 'ZONE_UNIMALL',
    name: 'Uni-Mall Commercial Deck',
    category: 'Commercial, Retail & Banking',
    nearby_landmarks: ['Uni-Mall', 'Food Court', 'Post Office', 'SBI Branch'],
    theoretical_capacity: 350,
    operational_capacity: 320,
    camera_id: 'CAM_UNIMALL_01',
    status: 'FILLING',
    current_count: 262,
    occupancy_rate: 0.82,
    walking_distances_meters: {
      Block_1: 420,
      Block_26_CSE: 340,
      Block_32: 280,
      Block_34: 290,
      Uni_Mall: 20
    }
  },
  {
    id: 'ZONE_ARCH',
    name: 'Architecture Block Ground',
    category: 'Design & Applied Arts',
    nearby_landmarks: ['Architecture Block', 'Product Design Labs', 'Exhibition Foyer'],
    theoretical_capacity: 130,
    operational_capacity: 120,
    camera_id: 'CAM_ARCH_01',
    status: 'AVAILABLE',
    current_count: 58,
    occupancy_rate: 0.48,
    walking_distances_meters: {
      Block_1: 350,
      Block_26_CSE: 400,
      Block_32: 380,
      Block_34: 460,
      Uni_Mall: 180
    }
  },
  {
    id: 'ZONE_MBFS',
    name: 'MB Food Square Parking',
    category: 'Dining & Social Precinct',
    nearby_landmarks: ['MB Food Square', 'Amphitheatre', 'Cafeterias'],
    theoretical_capacity: 220,
    operational_capacity: 200,
    camera_id: 'CAM_MBFS_01',
    status: 'FILLING',
    current_count: 158,
    occupancy_rate: 0.79,
    walking_distances_meters: {
      Block_1: 420,
      Block_26_CSE: 450,
      Block_32: 410,
      Block_34: 490,
      Uni_Mall: 190
    }
  },
  {
    id: 'ZONE_LAW',
    name: 'Law Block Courtyard Parking',
    category: 'School of Law & Social Sciences',
    nearby_landmarks: ['Law Block', 'Moot Court Hall', 'Legal Aid Clinic'],
    theoretical_capacity: 120,
    operational_capacity: 110,
    camera_id: 'CAM_LAW_01',
    status: 'AVAILABLE',
    current_count: 51,
    occupancy_rate: 0.46,
    walking_distances_meters: {
      Block_1: 600,
      Block_26_CSE: 520,
      Block_32: 440,
      Block_34: 380,
      Uni_Mall: 360
    }
  },
  {
    id: 'ZONE_HOSPITAL',
    name: 'Mittal Hospital & Health Center Ground',
    category: 'Emergency & Healthcare',
    nearby_landmarks: ['Shri Baldev Raj Mittal Hospital', 'Pharmacy', 'Trauma Bay'],
    theoretical_capacity: 95,
    operational_capacity: 90,
    camera_id: 'CAM_HOSPITAL_01',
    status: 'AVAILABLE',
    current_count: 36,
    occupancy_rate: 0.40,
    walking_distances_meters: {
      Block_1: 380,
      Block_26_CSE: 420,
      Block_32: 390,
      Block_34: 470,
      Uni_Mall: 220
    }
  },
  {
    id: 'ZONE_SPORTS',
    name: 'Sports Complex & Stadium Parking',
    category: 'Athletics & Large Events',
    nearby_landmarks: ['Olympic Stadium', 'Swimming Pool', 'Badminton Arena'],
    theoretical_capacity: 290,
    operational_capacity: 265,
    camera_id: 'CAM_SPORTS_01',
    status: 'AVAILABLE',
    current_count: 78,
    occupancy_rate: 0.29,
    walking_distances_meters: {
      Block_1: 500,
      Block_26_CSE: 580,
      Block_32: 520,
      Block_34: 430,
      Uni_Mall: 490
    }
  },
  {
    id: 'ZONE_BH1',
    name: 'Boys Hostel 1-3 Residential Deck',
    category: 'Student Residential Precinct',
    nearby_landmarks: ['Boys Hostel 1', 'Boys Hostel 2', 'Night Canteen'],
    theoretical_capacity: 220,
    operational_capacity: 200,
    camera_id: 'CAM_BH1_01',
    status: 'FILLING',
    current_count: 154,
    occupancy_rate: 0.77,
    walking_distances_meters: {
      Block_1: 820,
      Block_26_CSE: 740,
      Block_32: 680,
      Block_34: 590,
      Uni_Mall: 610
    }
  }
];

export const MOCK_SYSTEM_HEALTH: SystemHealth = {
  status: 'healthy',
  service: 'LPU Campus Parking Intelligence System',
  campus: 'Lovely Professional University (Phagwara, Punjab)',
  total_monitored_zones: 12,
  forecast_horizons_minutes: [15, 30, 60],
  ml_model: {
    xgboost_loaded: true,
    error: null,
    version: 'v2.4.1-lgb-ensemble',
    trained_on: 'live_telemetry_and_lpu_academic_calendar'
  },
  data_mode: 'live',
  yolo_model: {
    loaded: true,
    server_side: true,
    note: 'YOLOv8x-CCTV fine-tuned on campus grounds'
  },
  timestamp: new Date().toISOString()
};

export function generateMockRecommendations(destination: string, horizonMinutes: number): RecommendationResponse {
  const targetBlock = CAMPUS_BLOCKS.find(b => b.id === destination) || CAMPUS_BLOCKS[1];
  
  const ranked = MOCK_ZONES.map(z => {
    const dist = z.walking_distances_meters[destination] || 350;
    const baseOcc = z.occupancy_rate || 0.5;
    
    // Growth factor based on horizon minutes
    const surge = horizonMinutes === 60 ? 0.12 : horizonMinutes === 30 ? 0.06 : 0.02;
    const predictedOcc = Math.min(0.99, Math.max(0.15, baseOcc + surge));
    const predictedCount = Math.round(predictedOcc * z.operational_capacity);
    const available = Math.max(0, z.operational_capacity - predictedCount);
    
    // Distance penalty vs Space availability score
    const pFree = Math.max(0.01, 1 - Math.pow(predictedOcc, 3));
    const pWalk = Math.max(0.1, 1 - (dist / 1200));
    const score = Number((0.6 * pFree + 0.4 * pWalk).toFixed(3));
    
    const status: 'AVAILABLE' | 'FILLING' | 'FULL' = 
      predictedOcc >= 0.90 ? 'FULL' : predictedOcc >= 0.70 ? 'FILLING' : 'AVAILABLE';

    return {
      zone_id: z.id,
      zone_name: z.name,
      score,
      predicted_occupancy_rate: Number(predictedOcc.toFixed(2)),
      predicted_count: predictedCount,
      available_spaces: available,
      walking_distance_meters: dist,
      status,
      saturation_prob: Number((Math.pow(predictedOcc, 4)).toFixed(2)),
      p_free: Number(pFree.toFixed(2)),
      p_walk: Number(pWalk.toFixed(2)),
      operational_capacity: z.operational_capacity,
      category: z.category,
      camera_id: z.camera_id
    };
  }).sort((a, b) => b.score - a.score);

  const bestZone = ranked[0];
  const tip = bestZone.status === 'FULL'
    ? `All nearby zones approaching 90% saturation at +${horizonMinutes}m. Consider parking at ${ranked.find(z => z.status === 'AVAILABLE')?.zone_name || 'Uni-Mall'} for guaranteed bay entry.`
    : `Optimal bay available at ${bestZone.zone_name} (${bestZone.walking_distance_meters}m walking distance, ${(bestZone.walking_distance_meters / 80).toFixed(1)} min walk).`;

  const now = new Date();
  const arrivalDate = new Date(now.getTime() + horizonMinutes * 60000);

  return {
    destination: targetBlock.id,
    horizon_minutes: horizonMinutes,
    recommended_zones: ranked,
    counterfactual_tip: tip,
    requested_block: targetBlock.id,
    requested_block_name: targetBlock.name,
    destination_source: 'user_selection',
    uses_adjacent_block: false,
    data_mode: 'live',
    arrival_time: arrivalDate.toISOString(),
    forecast_basis: 'live'
  };
}

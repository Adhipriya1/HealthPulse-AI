import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'doctor' | 'nurse' | 'coordinator';
  department: string | null;
  created_at: string;
  updated_at: string;
};

export type Patient = {
  id: string;
  patient_id: string;
  full_name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  contact_number: string | null;
  address: string | null;
  admission_date: string;
  discharge_date: string | null;
  status: 'admitted' | 'discharged' | 'critical' | 'stable';
  condition: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  assigned_doctor_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

// New Medical Data Types
export type VitalSigns = {
  id: string;
  patient_id: string;
  systolic_bp: number;
  diastolic_bp: number;
  heart_rate: number;
  temperature: number;
  respiratory_rate: number;
  oxygen_saturation: number;
  blood_sugar: number;
  recorded_at: string;
  recorded_by: string | null;
};

export type ECGReading = {
  id: string;
  patient_id: string;
  ecg_data: number[]; // Array of ECG waveform data points
  heart_rate: number;
  rhythm: 'normal' | 'atrial_fibrillation' | 'bradycardia' | 'tachycardia' | 'arrhythmia';
  interpretation: string;
  recorded_at: string;
  recorded_by: string | null;
};

export type LabResults = {
  id: string;
  patient_id: string;
  test_type: 'blood_work' | 'urine' | 'imaging' | 'biopsy' | 'other';
  test_name: string;
  result_value: string;
  normal_range: string;
  status: 'normal' | 'abnormal' | 'critical';
  notes: string | null;
  recorded_at: string;
  recorded_by: string | null;
};

export type Medication = {
  id: string;
  patient_id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  route: 'oral' | 'iv' | 'im' | 'subcutaneous' | 'topical';
  start_date: string;
  end_date: string | null;
  prescribed_by: string | null;
  notes: string | null;
};

export type PatientReport = {
  id: string;
  patient_id: string;
  report_type: 'comprehensive' | 'vital_signs' | 'ecg' | 'lab_results' | 'medication';
  generated_at: string;
  generated_by: string | null;
  report_data: {
    patient_info: Patient;
    vital_signs: VitalSigns[];
    ecg_readings: ECGReading[];
    lab_results: LabResults[];
    medications: Medication[];
    summary: string;
    recommendations: string[];
  };
};

export type Supply = {
  id: string;
  name: string;
  category: 'medication' | 'equipment' | 'ppe' | 'consumable';
  current_stock: number;
  minimum_threshold: number;
  unit: string;
  location: string | null;
  expiry_date: string | null;
  last_restocked: string;
  supplier: string | null;
  status: 'adequate' | 'low' | 'critical' | 'expired';
  created_at: string;
  updated_at: string;
};

export type Alert = {
  id: string;
  alert_type: 'surge_warning' | 'supply_low' | 'staff_shortage' | 'patient_critical' | 'system';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  status: 'active' | 'acknowledged' | 'resolved';
  created_by: string | null;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  resolved_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type SurgeEvent = {
  id: string;
  event_name: string;
  event_type: 'festival' | 'pollution' | 'epidemic' | 'other';
  start_date: string;
  end_date: string | null;
  predicted_surge: number | null;
  actual_surge: number | null;
  status: 'upcoming' | 'active' | 'completed';
  severity_level: 'low' | 'medium' | 'high' | 'critical';
  description: string | null;
  created_at: string;
  updated_at: string;
};

export type Recommendation = {
  id: string;
  recommendation_type: 'staffing' | 'supply' | 'advisory' | 'capacity';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  title: string;
  description: string;
  action_items: unknown[];
  target_date: string | null;
  status: 'pending' | 'in-progress' | 'implemented' | 'dismissed';
  created_by_system: boolean;
  implemented_by: string | null;
  implemented_at: string | null;
  created_at: string;
  updated_at: string;
};
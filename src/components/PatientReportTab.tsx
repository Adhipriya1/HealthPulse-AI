import { useEffect, useState } from 'react';
import { FileText, Download, Heart, Activity, Thermometer, Droplets, Stethoscope, Pill, Calendar, User, Phone, MapPin, Clock, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { supabase, Patient, VitalSigns, ECGReading, LabResults, Medication, PatientReport } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import React from 'react';

interface ECGChartProps {
  ecgData: number[];
  heartRate: number;
  rhythm: string;
}

const ECGChart = ({ ecgData, heartRate, rhythm }: ECGChartProps) => {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !ecgData.length) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const padding = 20;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Draw grid
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    
    // Horizontal grid lines
    for (let i = 0; i <= 10; i++) {
      const y = padding + (chartHeight / 10) * i;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    // Vertical grid lines
    for (let i = 0; i <= 20; i++) {
      const x = padding + (chartWidth / 20) * i;
      ctx.beginPath();
      ctx.moveTo(x, padding);
      ctx.lineTo(x, height - padding);
      ctx.stroke();
    }

    // Draw ECG waveform
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2;
    ctx.beginPath();

    const stepX = chartWidth / (ecgData.length - 1);
    const maxValue = Math.max(...ecgData);
    const minValue = Math.min(...ecgData);
    const range = maxValue - minValue || 1;

    ecgData.forEach((value, index) => {
      const x = padding + index * stepX;
      const y = padding + chartHeight - ((value - minValue) / range) * chartHeight;
      
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });

    ctx.stroke();

    // Draw labels
    ctx.fillStyle = '#374151';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`Heart Rate: ${heartRate} BPM`, width / 2, padding - 5);
    ctx.fillText(`Rhythm: ${rhythm.replace('_', ' ').toUpperCase()}`, width / 2, height - 5);
  }, [ecgData, heartRate, rhythm]);

  return (
    <div className="bg-white rounded-lg p-4 border border-gray-200">
      <h4 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
        <Activity className="w-5 h-5 text-red-600" />
        ECG Reading
      </h4>
      <canvas
        ref={canvasRef}
        width={600}
        height={200}
        className="w-full border border-gray-300 rounded"
      />
    </div>
  );
};

export default function PatientReportTab() {
  const { profile } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [vitalSigns, setVitalSigns] = useState<VitalSigns[]>([]);
  const [ecgReadings, setEcgReadings] = useState<ECGReading[]>([]);
  const [labResults, setLabResults] = useState<LabResults[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [generatedReport, setGeneratedReport] = useState<PatientReport | null>(null);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const { data, error } = await supabase
        .from('patients')
        .select('*')
        .order('admission_date', { ascending: false });

      if (error) throw error;
      setPatients(data || []);
    } catch (error) {
      console.error('Error fetching patients:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPatientData = async (patientId: string) => {
    try {
      const [vitals, ecg, labs, meds] = await Promise.all([
        supabase.from('vital_signs').select('*').eq('patient_id', patientId).order('recorded_at', { ascending: false }),
        supabase.from('ecg_readings').select('*').eq('patient_id', patientId).order('recorded_at', { ascending: false }),
        supabase.from('lab_results').select('*').eq('patient_id', patientId).order('recorded_at', { ascending: false }),
        supabase.from('medications').select('*').eq('patient_id', patientId).order('start_date', { ascending: false })
      ]);

      setVitalSigns(vitals.data || []);
      setEcgReadings(ecg.data || []);
      setLabResults(labs.data || []);
      setMedications(meds.data || []);
    } catch (error) {
      console.error('Error fetching patient data:', error);
    }
  };

  const generatePatientReport = async () => {
    if (!selectedPatient) return;

    setGeneratingReport(true);
    try {
      await fetchPatientData(selectedPatient.id);

      // Generate sample data for demonstration
      const sampleVitalSigns: VitalSigns[] = [
        {
          id: '1',
          patient_id: selectedPatient.id,
          systolic_bp: 120,
          diastolic_bp: 80,
          heart_rate: 72,
          temperature: 98.6,
          respiratory_rate: 16,
          oxygen_saturation: 98,
          blood_sugar: 95,
          recorded_at: new Date().toISOString(),
          recorded_by: profile?.id || null
        }
      ];

      const sampleECG: ECGReading[] = [
        {
          id: '1',
          patient_id: selectedPatient.id,
          ecg_data: generateECGData(),
          heart_rate: 72,
          rhythm: 'normal',
          interpretation: 'Normal sinus rhythm. No acute changes.',
          recorded_at: new Date().toISOString(),
          recorded_by: profile?.id || null
        }
      ];

      const sampleLabResults: LabResults[] = [
        {
          id: '1',
          patient_id: selectedPatient.id,
          test_type: 'blood_work',
          test_name: 'Complete Blood Count',
          result_value: 'Normal',
          normal_range: 'Within normal limits',
          status: 'normal',
          notes: 'All values within normal range',
          recorded_at: new Date().toISOString(),
          recorded_by: profile?.id || null
        },
        {
          id: '2',
          patient_id: selectedPatient.id,
          test_type: 'blood_work',
          test_name: 'Blood Glucose',
          result_value: '95 mg/dL',
          normal_range: '70-100 mg/dL',
          status: 'normal',
          notes: 'Fasting glucose level',
          recorded_at: new Date().toISOString(),
          recorded_by: profile?.id || null
        }
      ];

      const sampleMedications: Medication[] = [
        {
          id: '1',
          patient_id: selectedPatient.id,
          medication_name: 'Metformin',
          dosage: '500mg',
          frequency: 'Twice daily',
          route: 'oral',
          start_date: new Date().toISOString(),
          end_date: null,
          prescribed_by: profile?.id || null,
          notes: 'For diabetes management'
        }
      ];

      const report: PatientReport = {
        id: `report_${Date.now()}`,
        patient_id: selectedPatient.id,
        report_type: 'comprehensive',
        generated_at: new Date().toISOString(),
        generated_by: profile?.id || null,
        report_data: {
          patient_info: selectedPatient,
          vital_signs: sampleVitalSigns,
          ecg_readings: sampleECG,
          lab_results: sampleLabResults,
          medications: sampleMedications,
          summary: generateSummary(selectedPatient, sampleVitalSigns, sampleECG, sampleLabResults),
          recommendations: generateRecommendations(selectedPatient, sampleVitalSigns, sampleECG, sampleLabResults)
        }
      };

      setGeneratedReport(report);
      setShowReportModal(true);
    } catch (error) {
      console.error('Error generating report:', error);
    } finally {
      setGeneratingReport(false);
    }
  };

  const generateECGData = (): number[] => {
    const data: number[] = [];
    const samples = 200;
    
    for (let i = 0; i < samples; i++) {
      const t = i / samples * 4; // 4 seconds of data
      let value = 0;
      
      // Generate realistic ECG waveform
      value += Math.sin(t * 2 * Math.PI * 1.2) * 0.3; // P wave
      value += Math.sin(t * 2 * Math.PI * 1.2 - Math.PI/3) * 0.8; // QRS complex
      value += Math.sin(t * 2 * Math.PI * 1.2 - Math.PI) * 0.2; // T wave
      
      // Add some noise
      value += (Math.random() - 0.5) * 0.1;
      
      data.push(value);
    }
    
    return data;
  };

  const generateSummary = (patient: Patient, vitals: VitalSigns[], ecg: ECGReading[], labs: LabResults[]): string => {
    const latestVitals = vitals[0];
    const latestECG = ecg[0];
    const latestLabs = labs[0];

    return `Patient ${patient.full_name} (${patient.patient_id}) is currently ${patient.status} with ${patient.condition}. 
    Vital signs show BP ${latestVitals?.systolic_bp}/${latestVitals?.diastolic_bp} mmHg, HR ${latestVitals?.heart_rate} BPM, 
    Temperature ${latestVitals?.temperature}°F, and Blood Sugar ${latestVitals?.blood_sugar} mg/dL. 
    ECG shows ${latestECG?.rhythm} rhythm with HR ${latestECG?.heart_rate} BPM. 
    Latest lab results indicate ${latestLabs?.status} status. Overall condition is ${patient.severity} severity.`;
  };

  const generateRecommendations = (patient: Patient, vitals: VitalSigns[], ecg: ECGReading[], labs: LabResults[]): string[] => {
    const recommendations: string[] = [];
    const latestVitals = vitals[0];

    if (latestVitals?.systolic_bp > 140 || latestVitals?.diastolic_bp > 90) {
      recommendations.push('Monitor blood pressure closely and consider antihypertensive medication');
    }

    if (latestVitals?.blood_sugar > 126) {
      recommendations.push('Blood sugar levels elevated - consider diabetes management protocol');
    }

    if (latestVitals?.heart_rate > 100) {
      recommendations.push('Tachycardia noted - monitor for cardiac complications');
    }

    if (patient.severity === 'critical') {
      recommendations.push('Patient requires intensive monitoring and immediate medical attention');
    }

    recommendations.push('Continue current treatment plan and monitor patient response');
    recommendations.push('Schedule follow-up appointment within 24-48 hours');

    return recommendations;
  };

  const downloadReport = () => {
    if (!generatedReport) return;

    const reportContent = `
PATIENT MEDICAL REPORT
Generated: ${new Date(generatedReport.generated_at).toLocaleString()}

PATIENT INFORMATION:
Name: ${generatedReport.report_data.patient_info.full_name}
Patient ID: ${generatedReport.report_data.patient_info.patient_id}
Age: ${generatedReport.report_data.patient_info.age}
Gender: ${generatedReport.report_data.patient_info.gender}
Status: ${generatedReport.report_data.patient_info.status}
Condition: ${generatedReport.report_data.patient_info.condition}
Severity: ${generatedReport.report_data.patient_info.severity}

VITAL SIGNS:
${generatedReport.report_data.vital_signs.map(v => `
Date: ${new Date(v.recorded_at).toLocaleString()}
Blood Pressure: ${v.systolic_bp}/${v.diastolic_bp} mmHg
Heart Rate: ${v.heart_rate} BPM
Temperature: ${v.temperature}°F
Respiratory Rate: ${v.respiratory_rate} breaths/min
Oxygen Saturation: ${v.oxygen_saturation}%
Blood Sugar: ${v.blood_sugar} mg/dL
`).join('\n')}

ECG FINDINGS:
${generatedReport.report_data.ecg_readings.map(e => `
Date: ${new Date(e.recorded_at).toLocaleString()}
Heart Rate: ${e.heart_rate} BPM
Rhythm: ${e.rhythm}
Interpretation: ${e.interpretation}
`).join('\n')}

LABORATORY RESULTS:
${generatedReport.report_data.lab_results.map(l => `
Test: ${l.test_name}
Result: ${l.result_value}
Normal Range: ${l.normal_range}
Status: ${l.status}
Notes: ${l.notes || 'None'}
`).join('\n')}

MEDICATIONS:
${generatedReport.report_data.medications.map(m => `
Medication: ${m.medication_name}
Dosage: ${m.dosage}
Frequency: ${m.frequency}
Route: ${m.route}
Start Date: ${new Date(m.start_date).toLocaleDateString()}
Notes: ${m.notes || 'None'}
`).join('\n')}

SUMMARY:
${generatedReport.report_data.summary}

RECOMMENDATIONS:
${generatedReport.report_data.recommendations.map((rec, index) => `${index + 1}. ${rec}`).join('\n')}

---
Report generated by: ${profile?.full_name || 'System'}
Generated at: ${new Date().toLocaleString()}
    `;

    const blob = new Blob([reportContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `patient_report_${generatedReport.report_data.patient_info.patient_id}_${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64" role="status" aria-label="Loading patients">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Patient Medical Reports</h2>
          <p className="text-gray-600">Generate comprehensive medical reports with ECG, vital signs, and lab results</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Patient for Report Generation</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {patients.map((patient) => (
            <div
              key={patient.id}
              className={`border rounded-lg p-4 cursor-pointer transition-all ${
                selectedPatient?.id === patient.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
              }`}
              onClick={() => setSelectedPatient(patient)}
            >
              <div className="flex items-start justify-between mb-2">
                <h4 className="font-semibold text-gray-900">{patient.full_name}</h4>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                  patient.severity === 'critical' ? 'bg-red-100 text-red-800' :
                  patient.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                  patient.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {patient.severity}
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-1">ID: {patient.patient_id}</p>
              <p className="text-sm text-gray-600 mb-1">Age: {patient.age}</p>
              <p className="text-sm text-gray-600 mb-1">Condition: {patient.condition}</p>
              <p className="text-sm text-gray-600">Status: {patient.status}</p>
            </div>
          ))}
        </div>

        {selectedPatient && (
          <div className="mt-6 flex justify-center">
            <button
              onClick={generatePatientReport}
              disabled={generatingReport}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generatingReport ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Generating Report...
                </>
              ) : (
                <>
                  <FileText className="w-5 h-5" />
                  Generate Medical Report
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Report Modal */}
      {showReportModal && generatedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Medical Report</h2>
              <div className="flex gap-2">
                <button
                  onClick={downloadReport}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download
                </button>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Patient Information */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Patient Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Name</p>
                    <p className="font-semibold text-gray-900">{generatedReport.report_data.patient_info.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Patient ID</p>
                    <p className="font-semibold text-gray-900">{generatedReport.report_data.patient_info.patient_id}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Age</p>
                    <p className="font-semibold text-gray-900">{generatedReport.report_data.patient_info.age}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Gender</p>
                    <p className="font-semibold text-gray-900 capitalize">{generatedReport.report_data.patient_info.gender}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Status</p>
                    <p className="font-semibold text-gray-900 capitalize">{generatedReport.report_data.patient_info.status}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Condition</p>
                    <p className="font-semibold text-gray-900">{generatedReport.report_data.patient_info.condition}</p>
                  </div>
                </div>
              </div>

              {/* Vital Signs */}
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Heart className="w-5 h-5 text-red-600" />
                  Vital Signs
                </h3>
                {generatedReport.report_data.vital_signs.map((vital, index) => (
                  <div key={index} className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 p-3 bg-gray-50 rounded">
                    <div className="text-center">
                      <p className="text-xs text-gray-600">Blood Pressure</p>
                      <p className="font-semibold text-gray-900">{vital.systolic_bp}/{vital.diastolic_bp} mmHg</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-600">Heart Rate</p>
                      <p className="font-semibold text-gray-900">{vital.heart_rate} BPM</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-600">Temperature</p>
                      <p className="font-semibold text-gray-900">{vital.temperature}°F</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-600">Blood Sugar</p>
                      <p className="font-semibold text-gray-900">{vital.blood_sugar} mg/dL</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-600">Respiratory Rate</p>
                      <p className="font-semibold text-gray-900">{vital.respiratory_rate} breaths/min</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-600">Oxygen Saturation</p>
                      <p className="font-semibold text-gray-900">{vital.oxygen_saturation}%</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* ECG Reading */}
              {generatedReport.report_data.ecg_readings.map((ecg, index) => (
                <ECGChart
                  key={index}
                  ecgData={ecg.ecg_data}
                  heartRate={ecg.heart_rate}
                  rhythm={ecg.rhythm}
                />
              ))}

              {/* Lab Results */}
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Droplets className="w-5 h-5 text-blue-600" />
                  Laboratory Results
                </h3>
                <div className="space-y-3">
                  {generatedReport.report_data.lab_results.map((lab, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                      <div>
                        <p className="font-semibold text-gray-900">{lab.test_name}</p>
                        <p className="text-sm text-gray-600">{lab.result_value} ({lab.normal_range})</p>
                      </div>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        lab.status === 'normal' ? 'bg-green-100 text-green-800' :
                        lab.status === 'abnormal' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {lab.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Medications */}
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Pill className="w-5 h-5 text-green-600" />
                  Current Medications
                </h3>
                <div className="space-y-3">
                  {generatedReport.report_data.medications.map((med, index) => (
                    <div key={index} className="p-3 bg-gray-50 rounded">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-semibold text-gray-900">{med.medication_name}</p>
                          <p className="text-sm text-gray-600">{med.dosage} - {med.frequency}</p>
                          <p className="text-sm text-gray-600">Route: {med.route}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600">Start: {new Date(med.start_date).toLocaleDateString()}</p>
                          {med.end_date && (
                            <p className="text-sm text-gray-600">End: {new Date(med.end_date).toLocaleDateString()}</p>
                          )}
                        </div>
                      </div>
                      {med.notes && (
                        <p className="text-sm text-gray-600 mt-2">Notes: {med.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  Medical Summary
                </h3>
                <p className="text-gray-700">{generatedReport.report_data.summary}</p>
              </div>

              {/* Recommendations */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  Recommendations
                </h3>
                <ul className="space-y-2">
                  {generatedReport.report_data.recommendations.map((rec, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-green-600 mt-1">•</span>
                      <span className="text-gray-700">{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
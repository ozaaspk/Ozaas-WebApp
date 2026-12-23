import { KARACHI_NEIGHBORHOODS } from './karachiAreas';

export interface CityAreaOption {
  id: string;
  label: string;
  type: 'Area / Sector' | 'Street / Road' | 'Phase / Block' | 'Colony / Town';
  lat: number;
  lng: number;
}

interface RawAreaSeed {
  label: string;
  type: CityAreaOption['type'];
  dLat?: number;
  dLng?: number;
}

const CITY_AREA_SEEDS: Record<string, RawAreaSeed[]> = {
  lahore: [
    { label: 'DHA Phase 1', type: 'Phase / Block', dLat: -0.04, dLng: 0.04 },
    { label: 'DHA Phase 2', type: 'Phase / Block', dLat: -0.05, dLng: 0.05 },
    { label: 'DHA Phase 3', type: 'Phase / Block', dLat: -0.055, dLng: 0.045 },
    { label: 'DHA Phase 4', type: 'Phase / Block', dLat: -0.06, dLng: 0.03 },
    { label: 'DHA Phase 5', type: 'Phase / Block', dLat: -0.065, dLng: 0.05 },
    { label: 'DHA Phase 6', type: 'Phase / Block', dLat: -0.06, dLng: 0.08 },
    { label: 'DHA Phase 7', type: 'Phase / Block', dLat: -0.05, dLng: 0.1 },
    { label: 'DHA Phase 8', type: 'Phase / Block', dLat: -0.02, dLng: 0.08 },
    { label: 'Gulberg I', type: 'Area / Sector', dLat: 0.0, dLng: -0.01 },
    { label: 'Gulberg II', type: 'Area / Sector', dLat: -0.01, dLng: -0.01 },
    { label: 'Gulberg III', type: 'Area / Sector', dLat: -0.02, dLng: -0.01 },
    { label: 'MM Alam Road, Gulberg III', type: 'Street / Road', dLat: -0.015, dLng: -0.012 },
    { label: 'Main Boulevard Gulberg', type: 'Street / Road', dLat: -0.012, dLng: -0.008 },
    { label: 'Liberty Market, Gulberg III', type: 'Area / Sector', dLat: -0.018, dLng: -0.015 },
    { label: 'Model Town (Blocks A–K)', type: 'Phase / Block', dLat: -0.045, dLng: -0.04 },
    { label: 'Johar Town (Blocks A–R)', type: 'Phase / Block', dLat: -0.065, dLng: -0.085 },
    { label: 'Bahria Town Lahore (Sectors A–F)', type: 'Area / Sector', dLat: -0.15, dLng: -0.17 },
    { label: 'Bahria Orchard', type: 'Area / Sector', dLat: -0.19, dLng: -0.13 },
    { label: 'Wapda Town', type: 'Colony / Town', dLat: -0.09, dLng: -0.09 },
    { label: 'Valencia Town', type: 'Colony / Town', dLat: -0.11, dLng: -0.095 },
    { label: 'Allama Iqbal Town', type: 'Colony / Town', dLat: -0.025, dLng: -0.065 },
    { label: 'Garden Town', type: 'Colony / Town', dLat: -0.025, dLng: -0.035 },
    { label: 'Faisal Town', type: 'Colony / Town', dLat: -0.04, dLng: -0.05 },
    { label: 'Township', type: 'Colony / Town', dLat: -0.075, dLng: -0.05 },
    { label: 'Cavalry Ground', type: 'Area / Sector', dLat: -0.02, dLng: 0.01 },
    { label: 'Lahore Cantt', type: 'Area / Sector', dLat: -0.01, dLng: 0.025 },
    { label: 'Askari 1–11', type: 'Phase / Block', dLat: -0.01, dLng: 0.04 },
    { label: 'Shadman 1 & 2', type: 'Area / Sector', dLat: 0.015, dLng: -0.03 },
    { label: 'Mall Road (Shahrah-e-Quaid-e-Azam)', type: 'Street / Road', dLat: 0.03, dLng: -0.03 },
    { label: 'Anarkali Bazaar', type: 'Street / Road', dLat: 0.035, dLng: -0.045 },
    { label: 'Ichhra / Ferozepur Road', type: 'Street / Road', dLat: 0.005, dLng: -0.038 },
    { label: 'Jail Road', type: 'Street / Road', dLat: 0.008, dLng: -0.02 },
    { label: 'Canal Bank Road', type: 'Street / Road', dLat: -0.01, dLng: -0.04 },
    { label: 'Raiwind Road', type: 'Street / Road', dLat: -0.12, dLng: -0.12 },
    { label: 'Samanabad', type: 'Colony / Town', dLat: 0.01, dLng: -0.055 },
    { label: 'Sabzazar', type: 'Colony / Town', dLat: -0.005, dLng: -0.09 },
    { label: 'Shahdara', type: 'Colony / Town', dLat: 0.09, dLng: -0.07 },
    { label: 'Lake City', type: 'Area / Sector', dLat: -0.14, dLng: -0.1 },
    { label: 'Paragon City / Barki Road', type: 'Area / Sector', dLat: -0.02, dLng: 0.09 },
  ],
  islamabad: [
    { label: 'Blue Area (Jinnah Avenue)', type: 'Street / Road', dLat: 0.02, dLng: 0.01 },
    { label: 'Sector F-6 (Super Market & Streets)', type: 'Phase / Block', dLat: 0.04, dLng: 0.03 },
    { label: 'Sector F-7 (Jinnah Super & Streets)', type: 'Phase / Block', dLat: 0.035, dLng: 0.005 },
    { label: 'Sector F-8 (Markaz & Streets)', type: 'Phase / Block', dLat: 0.025, dLng: -0.01 },
    { label: 'Sector F-10 (Markaz & Streets)', type: 'Phase / Block', dLat: 0.01, dLng: -0.035 },
    { label: 'Sector F-11 (Markaz & Streets)', type: 'Phase / Block', dLat: 0.0, dLng: -0.055 },
    { label: 'Sector E-7 (Hillside)', type: 'Phase / Block', dLat: 0.045, dLng: 0.0 },
    { label: 'Sector E-11 (Golra)', type: 'Phase / Block', dLat: 0.015, dLng: -0.065 },
    { label: 'Sector G-6 (Aabpara & Melody)', type: 'Phase / Block', dLat: 0.03, dLng: 0.04 },
    { label: 'Sector G-7 (Sitara Market)', type: 'Phase / Block', dLat: 0.02, dLng: 0.02 },
    { label: 'Sector G-8', type: 'Phase / Block', dLat: 0.012, dLng: 0.002 },
    { label: 'Sector G-9 (Karachi Company)', type: 'Phase / Block', dLat: 0.003, dLng: -0.015 },
    { label: 'Sector G-10', type: 'Phase / Block', dLat: -0.005, dLng: -0.03 },
    { label: 'Sector G-11', type: 'Phase / Block', dLat: -0.015, dLng: -0.05 },
    { label: 'Sector G-13', type: 'Phase / Block', dLat: -0.035, dLng: -0.08 },
    { label: 'Sector G-15', type: 'Phase / Block', dLat: -0.05, dLng: -0.11 },
    { label: 'Sector I-8 (Markaz & Streets)', type: 'Phase / Block', dLat: -0.015, dLng: 0.025 },
    { label: 'Sector I-9', type: 'Phase / Block', dLat: -0.022, dLng: 0.005 },
    { label: 'Sector I-10', type: 'Phase / Block', dLat: -0.03, dLng: -0.015 },
    { label: 'Sector D-12', type: 'Phase / Block', dLat: 0.01, dLng: -0.09 },
    { label: 'Sector B-17 (Multi Gardens)', type: 'Phase / Block', dLat: 0.0, dLng: -0.22 },
    { label: 'Margalla Road', type: 'Street / Road', dLat: 0.048, dLng: 0.01 },
    { label: 'Srinagar (Kashmir) Highway', type: 'Street / Road', dLat: 0.0, dLng: 0.0 },
    { label: 'Club Road / Diplomatic Enclave', type: 'Street / Road', dLat: 0.035, dLng: 0.065 },
    { label: 'Chak Shahzad & Park Road', type: 'Area / Sector', dLat: 0.0, dLng: 0.1 },
    { label: 'Bani Gala', type: 'Area / Sector', dLat: 0.03, dLng: 0.11 },
    { label: 'Bahria Enclave', type: 'Area / Sector', dLat: 0.01, dLng: 0.16 },
    { label: 'DHA Islamabad Phases 1–5', type: 'Phase / Block', dLat: -0.14, dLng: 0.08 },
    { label: 'Gulberg Greens', type: 'Area / Sector', dLat: -0.08, dLng: 0.1 },
    { label: 'PWD Housing Society / Soan Garden', type: 'Colony / Town', dLat: -0.12, dLng: 0.09 },
  ],
  rawalpindi: [
    { label: 'Saddar (Bank Road & Kashmir Road)', type: 'Street / Road', dLat: 0.03, dLng: 0.03 },
    { label: 'Murree Road', type: 'Street / Road', dLat: 0.05, dLng: 0.04 },
    { label: 'Satellite Town (Blocks A–F)', type: 'Phase / Block', dLat: 0.065, dLng: 0.05 },
    { label: 'Chaklala Scheme III', type: 'Area / Sector', dLat: 0.02, dLng: 0.07 },
    { label: 'Bahria Town Phases 1–8', type: 'Phase / Block', dLat: -0.07, dLng: 0.09 },
    { label: 'DHA Phases 1–2', type: 'Phase / Block', dLat: -0.06, dLng: 0.06 },
    { label: 'Commercial Market', type: 'Area / Sector', dLat: 0.065, dLng: 0.055 },
    { label: 'Chandni Chowk / Shamsabad', type: 'Street / Road', dLat: 0.07, dLng: 0.06 },
    { label: 'Askari 1–14', type: 'Phase / Block', dLat: 0.0, dLng: 0.03 },
    { label: 'Peshawar Road / Westridge 1–3', type: 'Street / Road', dLat: 0.04, dLng: -0.01 },
    { label: 'Adiala Road', type: 'Street / Road', dLat: -0.03, dLng: 0.01 },
    { label: 'Gulraiz Housing Scheme', type: 'Colony / Town', dLat: 0.005, dLng: 0.08 },
    { label: 'Tench Bhatta / Peoples Colony', type: 'Colony / Town', dLat: 0.02, dLng: 0.015 },
    { label: 'Raja Bazaar', type: 'Street / Road', dLat: 0.048, dLng: 0.042 },
  ],
  hyderabad: [
    { label: 'Latifabad Units 1–12', type: 'Phase / Block', dLat: -0.02, dLng: 0.01 },
    { label: 'Qasimabad Phase 1 & 2', type: 'Phase / Block', dLat: 0.01, dLng: -0.03 },
    { label: 'Auto Bhan Road', type: 'Street / Road', dLat: -0.01, dLng: 0.0 },
    { label: 'Saddar Hyderabad', type: 'Area / Sector', dLat: 0.0, dLng: 0.01 },
    { label: 'Thandi Sarak', type: 'Street / Road', dLat: 0.005, dLng: 0.005 },
    { label: 'Citizen Colony', type: 'Colony / Town', dLat: 0.015, dLng: -0.02 },
    { label: 'Heerabad', type: 'Area / Sector', dLat: 0.01, dLng: 0.02 },
    { label: 'Resham Bazaar / Tilak Chari', type: 'Street / Road', dLat: 0.005, dLng: 0.018 },
    { label: 'Kohsar Housing Society', type: 'Colony / Town', dLat: -0.03, dLng: -0.02 },
    { label: 'Hussainabad / Jamshoro Road', type: 'Street / Road', dLat: 0.02, dLng: -0.04 },
    { label: 'SITE Area Hyderabad', type: 'Area / Sector', dLat: -0.025, dLng: 0.03 },
  ],
  faisalabad: [
    { label: 'D Ground (Peoples Colony No. 1)', type: 'Area / Sector', dLat: -0.01, dLng: 0.01 },
    { label: 'Peoples Colony No. 2', type: 'Colony / Town', dLat: -0.015, dLng: 0.02 },
    { label: 'Madina Town', type: 'Colony / Town', dLat: 0.005, dLng: 0.03 },
    { label: 'Susan Road', type: 'Street / Road', dLat: 0.002, dLng: 0.025 },
    { label: 'Kohinoor City / Jaranwala Road', type: 'Street / Road', dLat: -0.005, dLng: 0.035 },
    { label: 'Gulberg / Jinnah Colony', type: 'Colony / Town', dLat: 0.01, dLng: -0.01 },
    { label: 'Model Town Faisalabad', type: 'Area / Sector', dLat: 0.02, dLng: 0.01 },
    { label: 'Civil Lines', type: 'Area / Sector', dLat: 0.015, dLng: 0.0 },
    { label: 'Sargodha Road / Millat Town', type: 'Street / Road', dLat: 0.04, dLng: 0.0 },
    { label: 'Satiana Road', type: 'Street / Road', dLat: -0.025, dLng: 0.015 },
    { label: 'Clock Tower / Eight Bazaars', type: 'Street / Road', dLat: 0.005, dLng: -0.002 },
    { label: 'Wapda City / Canal Expressway', type: 'Area / Sector', dLat: 0.015, dLng: 0.06 },
  ],
  multan: [
    { label: 'Multan Cantt', type: 'Area / Sector', dLat: -0.01, dLng: -0.02 },
    { label: 'Gulgasht Colony', type: 'Colony / Town', dLat: 0.02, dLng: -0.01 },
    { label: 'Bosan Road', type: 'Street / Road', dLat: 0.03, dLng: -0.005 },
    { label: 'Model Town Multan', type: 'Area / Sector', dLat: 0.025, dLng: 0.01 },
    { label: 'Shah Rukn-e-Alam Colony', type: 'Colony / Town', dLat: 0.01, dLng: 0.025 },
    { label: 'New Multan', type: 'Colony / Town', dLat: 0.015, dLng: 0.03 },
    { label: 'Wapda Town', type: 'Colony / Town', dLat: 0.05, dLng: -0.01 },
    { label: 'DHA Multan', type: 'Phase / Block', dLat: 0.06, dLng: -0.03 },
    { label: 'Abdali Road / Nishtar Road', type: 'Street / Road', dLat: 0.0, dLng: -0.01 },
    { label: 'Hussain Agahi', type: 'Street / Road', dLat: -0.005, dLng: 0.005 },
    { label: 'Mumtazabad', type: 'Colony / Town', dLat: -0.025, dLng: 0.015 },
  ],
  peshawar: [
    { label: 'Hayatabad Phases 1–7', type: 'Phase / Block', dLat: -0.03, dLng: -0.1 },
    { label: 'University Town', type: 'Colony / Town', dLat: 0.0, dLng: -0.05 },
    { label: 'University Road', type: 'Street / Road', dLat: -0.005, dLng: -0.06 },
    { label: 'Peshawar Cantt / Saddar Road', type: 'Street / Road', dLat: 0.0, dLng: -0.01 },
    { label: 'Tehkal', type: 'Area / Sector', dLat: 0.0, dLng: -0.035 },
    { label: 'Gulbahar', type: 'Colony / Town', dLat: 0.005, dLng: 0.02 },
    { label: 'Warsak Road', type: 'Street / Road', dLat: 0.04, dLng: -0.02 },
    { label: 'Ring Road', type: 'Street / Road', dLat: -0.02, dLng: 0.0 },
    { label: 'Regi Model Town', type: 'Area / Sector', dLat: 0.02, dLng: -0.1 },
    { label: 'Kohat Road', type: 'Street / Road', dLat: -0.03, dLng: 0.01 },
    { label: 'Charsadda Road', type: 'Street / Road', dLat: 0.035, dLng: 0.015 },
    { label: 'Qissa Khwani Bazaar', type: 'Street / Road', dLat: 0.005, dLng: 0.01 },
  ],
  quetta: [
    { label: 'Jinnah Road', type: 'Street / Road', dLat: 0.0, dLng: 0.0 },
    { label: 'Zarghoon Road', type: 'Street / Road', dLat: 0.005, dLng: 0.01 },
    { label: 'Model Town Quetta', type: 'Area / Sector', dLat: 0.01, dLng: 0.015 },
    { label: 'Quetta Cantt', type: 'Area / Sector', dLat: 0.02, dLng: 0.02 },
    { label: 'Satellite Town Quetta', type: 'Colony / Town', dLat: -0.02, dLng: -0.01 },
    { label: 'Samungli Road', type: 'Street / Road', dLat: 0.015, dLng: -0.02 },
    { label: 'Sariab Road', type: 'Street / Road', dLat: -0.03, dLng: 0.0 },
    { label: 'Shahbaz Town', type: 'Colony / Town', dLat: 0.01, dLng: -0.015 },
    { label: 'Brewery Road', type: 'Street / Road', dLat: -0.005, dLng: -0.025 },
    { label: 'Alamdar Road / Liaquat Bazaar', type: 'Street / Road', dLat: 0.005, dLng: 0.02 },
  ],
  gujranwala: [
    { label: 'Model Town Gujranwala', type: 'Area / Sector' },
    { label: 'Satellite Town', type: 'Colony / Town' },
    { label: 'Peoples Colony', type: 'Colony / Town' },
    { label: 'Civil Lines', type: 'Area / Sector' },
    { label: 'Master City', type: 'Area / Sector' },
    { label: 'Citi Housing Gujranwala', type: 'Area / Sector' },
    { label: 'DC Road / GT Road', type: 'Street / Road' },
    { label: 'Wapda Town', type: 'Colony / Town' },
    { label: 'Rahwali Cantt', type: 'Area / Sector' },
  ],
  sialkot: [
    { label: 'Sialkot Cantt', type: 'Area / Sector' },
    { label: 'Model Town Sialkot', type: 'Area / Sector' },
    { label: 'Kashmir Road', type: 'Street / Road' },
    { label: 'Paris Road', type: 'Street / Road' },
    { label: 'Citi Housing Sialkot', type: 'Area / Sector' },
    { label: 'Defence Road', type: 'Street / Road' },
    { label: 'Shahabpura', type: 'Colony / Town' },
    { label: 'Rangpura / Allama Iqbal Chowk', type: 'Street / Road' },
  ],
  bahawalpur: [
    { label: 'Model Town A, B & C', type: 'Phase / Block' },
    { label: 'Satellite Town', type: 'Colony / Town' },
    { label: 'Civil Lines', type: 'Area / Sector' },
    { label: 'Baghdad-ul-Jadid / University Road', type: 'Street / Road' },
    { label: 'Farid Gate / Circular Road', type: 'Street / Road' },
    { label: 'DHA Bahawalpur', type: 'Phase / Block' },
  ],
  sukkur: [
    { label: 'Military Road', type: 'Street / Road' },
    { label: 'Barrage Road', type: 'Street / Road' },
    { label: 'Minara Road', type: 'Street / Road' },
    { label: 'New Pind', type: 'Colony / Town' },
    { label: 'Shahi Bazaar', type: 'Street / Road' },
    { label: 'SITE Area Sukkur', type: 'Area / Sector' },
    { label: 'Workshop Road', type: 'Street / Road' },
  ],
  abbottabad: [
    { label: 'Mandian', type: 'Area / Sector' },
    { label: 'Supply', type: 'Area / Sector' },
    { label: 'Jinnahabad', type: 'Colony / Town' },
    { label: 'Abbottabad Cantt', type: 'Area / Sector' },
    { label: 'Kakul Road / PMA Road', type: 'Street / Road' },
    { label: 'Mansehra Road', type: 'Street / Road' },
    { label: 'Nawan Shehr / Bilal Town', type: 'Colony / Town' },
  ],
  sargodha: [
    { label: 'Satellite Town Sargodha', type: 'Colony / Town' },
    { label: 'University Road', type: 'Street / Road' },
    { label: 'Civil Lines / Club Road', type: 'Street / Road' },
    { label: 'Model Town', type: 'Area / Sector' },
    { label: 'PAF Road / Cantt', type: 'Street / Road' },
    { label: 'Khushab Road', type: 'Street / Road' },
  ],
  mardan: [
    { label: 'Sheikh Maltoon Town', type: 'Colony / Town' },
    { label: 'Bank Road / The Mall', type: 'Street / Road' },
    { label: 'Nowshera Road', type: 'Street / Road' },
    { label: 'Baghdada', type: 'Area / Sector' },
    { label: 'Par Hoti', type: 'Area / Sector' },
  ],
  mirpur: [
    { label: 'Sector F-1 to F-4', type: 'Phase / Block' },
    { label: 'Sector C-1 to C-4', type: 'Phase / Block' },
    { label: 'Allama Iqbal Road', type: 'Street / Road' },
    { label: 'Chitterpari', type: 'Area / Sector' },
    { label: 'Islamgarh', type: 'Colony / Town' },
  ],
  muzaffarabad: [
    { label: 'Chattar', type: 'Area / Sector' },
    { label: 'Plate / Upper Adda', type: 'Area / Sector' },
    { label: 'Gojra', type: 'Area / Sector' },
    { label: 'Jalalabad', type: 'Area / Sector' },
    { label: 'Bank Road / Main Bazaar', type: 'Street / Road' },
  ],
  gilgit: [
    { label: 'Jutial', type: 'Area / Sector' },
    { label: 'Danyor', type: 'Area / Sector' },
    { label: 'Konodas', type: 'Area / Sector' },
    { label: 'NLI Market / Shahrah-e-Quaid-e-Azam', type: 'Street / Road' },
  ],
  skardu: [
    { label: 'Yadgar Chowk / Hussainabad', type: 'Street / Road' },
    { label: 'Aliabad / College Road', type: 'Street / Road' },
    { label: 'Olding / Satpara Road', type: 'Street / Road' },
  ],
  gwadar: [
    { label: 'Marine Drive / Koh-e-Batil', type: 'Street / Road' },
    { label: 'Sanghar Housing Scheme', type: 'Area / Sector' },
    { label: 'Jinnah Avenue / New Town', type: 'Street / Road' },
    { label: 'Airport Road', type: 'Street / Road' },
  ],
  dubai: [
    { label: 'Deira (Al Rigga / Al Muraqqabat)', type: 'Area / Sector' },
    { label: 'Bur Dubai / Al Karama', type: 'Area / Sector' },
    { label: 'Downtown Dubai / Business Bay', type: 'Area / Sector' },
    { label: 'Jumeirah / JLT / Dubai Marina', type: 'Area / Sector' },
    { label: 'Al Barsha / Al Quoz', type: 'Area / Sector' },
    { label: 'International City / Silicon Oasis', type: 'Area / Sector' },
    { label: 'Sheikh Zayed Road', type: 'Street / Road' },
  ],
  'abu dhabi': [
    { label: 'Al Khalidiya / Corniche Road', type: 'Street / Road' },
    { label: 'Al Reem Island / Al Maryah', type: 'Area / Sector' },
    { label: 'Madinat Zayed / Electra Street', type: 'Street / Road' },
    { label: 'Mussafah / Mohammed Bin Zayed City', type: 'Area / Sector' },
    { label: 'Khalifa City', type: 'Area / Sector' },
  ],
  riyadh: [
    { label: 'Al Olaya / King Fahd Road', type: 'Street / Road' },
    { label: 'Al Malaz / Al Batha', type: 'Area / Sector' },
    { label: 'Al Sulaimaniya / Al Rawdah', type: 'Area / Sector' },
    { label: 'Al Yasmin / Hittin / Al Nakheel', type: 'Area / Sector' },
  ],
  jeddah: [
    { label: 'Al Rawdah / Tahlia Street', type: 'Street / Road' },
    { label: 'Al Hamra / Corniche', type: 'Area / Sector' },
    { label: 'Al Balad / Aziziya', type: 'Area / Sector' },
    { label: 'Al Rehab / Al Safa', type: 'Area / Sector' },
  ],
  doha: [
    { label: 'West Bay / Corniche', type: 'Area / Sector' },
    { label: 'Al Sadd / C-Ring Road', type: 'Street / Road' },
    { label: 'Old Airport / Najma', type: 'Area / Sector' },
    { label: 'The Pearl / Lusail', type: 'Area / Sector' },
  ],
  london: [
    { label: 'Central London / Westminster / Oxford St', type: 'Street / Road' },
    { label: 'East London (Ilford / East Ham / Whitechapel)', type: 'Area / Sector' },
    { label: 'South London (Tooting / Croydon / Wimbledon)', type: 'Area / Sector' },
    { label: 'West London (Southall / Ealing / Wembley)', type: 'Area / Sector' },
    { label: 'North London (Finchley / Enfield / Camden)', type: 'Area / Sector' },
  ],
  birmingham: [
    { label: 'Alum Rock / Sparkhill / Small Heath', type: 'Area / Sector' },
    { label: 'Edgbaston / Moseley', type: 'Area / Sector' },
    { label: 'City Centre / Bullring / Broad Street', type: 'Street / Road' },
    { label: 'Handsworth / Sutton Coldfield', type: 'Area / Sector' },
  ],
  manchester: [
    { label: 'Rusholme (Wilmslow Road / Curry Mile)', type: 'Street / Road' },
    { label: 'Longsight / Levenshulme', type: 'Area / Sector' },
    { label: 'Manchester City Centre / Deansgate', type: 'Street / Road' },
    { label: 'Cheetham Hill / Trafford', type: 'Area / Sector' },
  ],
  'new york': [
    { label: 'Manhattan / Midtown / 5th Ave', type: 'Street / Road' },
    { label: 'Brooklyn (Midwood / Coney Island Ave)', type: 'Area / Sector' },
    { label: 'Queens (Jackson Heights / Jamaica)', type: 'Area / Sector' },
    { label: 'Bronx / Staten Island', type: 'Area / Sector' },
  ],
  toronto: [
    { label: 'Downtown Toronto / Yonge St', type: 'Street / Road' },
    { label: 'Scarborough / Thorncliffe Park', type: 'Area / Sector' },
    { label: 'North York / Etobicoke', type: 'Area / Sector' },
    { label: 'Mississauga / Brampton', type: 'Area / Sector' },
  ],
  sydney: [
    { label: 'Sydney CBD / George St', type: 'Street / Road' },
    { label: 'Parramatta / Lakemba / Auburn', type: 'Area / Sector' },
    { label: 'Blacktown / Liverpool', type: 'Area / Sector' },
  ],
};

function buildGenericAreasForCity(
  cityName: string,
  countryCode: string,
  baseLat: number,
  baseLng: number
): CityAreaOption[] {
  const isPk = countryCode.toUpperCase() === 'PK';
  const slug = cityName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const templates: { label: string; type: CityAreaOption['type']; dLat: number; dLng: number }[] = isPk
    ? [
        { label: `Main Bazaar / City Center, ${cityName}`, type: 'Street / Road', dLat: 0, dLng: 0 },
        { label: `Model Town / Housing Society, ${cityName}`, type: 'Colony / Town', dLat: 0.008, dLng: 0.008 },
        { label: `Civil Lines / Cantt Road, ${cityName}`, type: 'Street / Road', dLat: -0.006, dLng: 0.006 },
        { label: `GT Road / Main Highway, ${cityName}`, type: 'Street / Road', dLat: 0.01, dLng: -0.005 },
        { label: `Satellite Town / New Colony, ${cityName}`, type: 'Colony / Town', dLat: -0.008, dLng: -0.008 },
        { label: `Commercial Market / Station Road, ${cityName}`, type: 'Street / Road', dLat: 0.003, dLng: 0.01 },
      ]
    : [
        { label: `City Center / Downtown, ${cityName}`, type: 'Area / Sector', dLat: 0, dLng: 0 },
        { label: `Main Street / Commercial District, ${cityName}`, type: 'Street / Road', dLat: 0.005, dLng: 0.005 },
        { label: `North Residential Quarter, ${cityName}`, type: 'Area / Sector', dLat: 0.01, dLng: 0 },
        { label: `South / Suburban District, ${cityName}`, type: 'Area / Sector', dLat: -0.01, dLng: 0 },
      ];

  return templates.map((item, idx) => ({
    id: `${slug}-area-${idx}`,
    label: item.label,
    type: item.type,
    lat: Number((baseLat + item.dLat).toFixed(4)),
    lng: Number((baseLng + item.dLng).toFixed(4)),
  }));
}

export function getDetailedAreasForCity(
  cityName: string,
  countryCode: string,
  baseLat = 24.9887,
  baseLng = 67.0652
): CityAreaOption[] {
  const normalizedCity = cityName.trim().toLowerCase();

  // Karachi: complete list from KARACHI_NEIGHBORHOODS + extra key Karachi streets & sectors
  if (normalizedCity === 'karachi') {
    const localAreas = KARACHI_NEIGHBORHOODS.filter(
      (n) => (n.zone || 'local') === 'local'
    ).map((n) => ({
      id: n.id,
      label: n.label,
      type: (n.label.includes('Road') || n.label.includes('Faisal') && n.label.includes('Shahrah')
        ? 'Street / Road'
        : n.label.includes('Block') || n.label.includes('Phase') || n.label.includes('Sector')
        ? 'Phase / Block'
        : 'Area / Sector') as CityAreaOption['type'],
      lat: n.lat,
      lng: n.lng,
    }));

    const extraKarachiStreets: CityAreaOption[] = [
      { id: 'khi-khayaban-ittehad', label: 'Khayaban-e-Ittehad, DHA', type: 'Street / Road', lat: 24.8035, lng: 67.0582 },
      { id: 'khi-khayaban-shahbaz', label: 'Khayaban-e-Shahbaz, DHA Phase 6', type: 'Street / Road', lat: 24.7945, lng: 67.0615 },
      { id: 'khi-zamzama', label: 'Zamzama Commercial Lane, DHA Phase 5', type: 'Street / Road', lat: 24.8124, lng: 67.0418 },
      { id: 'khi-bukhari', label: 'Bukhari Commercial, DHA Phase 6', type: 'Street / Road', lat: 24.7918, lng: 67.0672 },
      { id: 'khi-badar', label: 'Badar Commercial, DHA Phase 5', type: 'Street / Road', lat: 24.8005, lng: 67.0522 },
      { id: 'khi-boat-basin', label: 'Boat Basin / Clifton Block 5', type: 'Street / Road', lat: 24.8167, lng: 67.0249 },
      { id: 'khi-ma-jinnah', label: 'M.A. Jinnah Road / Bolton Market', type: 'Street / Road', lat: 24.8551, lng: 67.0085 },
      { id: 'khi-burns-road', label: 'Burns Road / Saddar', type: 'Street / Road', lat: 24.8558, lng: 67.0182 },
      { id: 'khi-khalid-bin-waleed', label: 'Khalid Bin Waleed Road, PECHS', type: 'Street / Road', lat: 24.8726, lng: 67.0568 },
      { id: 'khi-tipu-sultan', label: 'Tipu Sultan Road', type: 'Street / Road', lat: 24.8781, lng: 67.0785 },
      { id: 'khi-korangi-ind', label: 'Korangi Industrial Area / Sector 15–31', type: 'Area / Sector', lat: 24.8321, lng: 67.1294 },
      { id: 'khi-malir-cantt', label: 'Malir Cantt', type: 'Area / Sector', lat: 24.9465, lng: 67.2134 },
      { id: 'khi-site', label: 'SITE Industrial Area', type: 'Area / Sector', lat: 24.8992, lng: 66.9932 },
      { id: 'khi-orangi', label: 'Orangi Town (Sectors 1–15)', type: 'Colony / Town', lat: 24.9502, lng: 66.9942 },
      { id: 'khi-baldia', label: 'Baldia Town / Hub River Road', type: 'Colony / Town', lat: 24.9225, lng: 66.9522 },
      { id: 'khi-kemari', label: 'Keamari / Clifton Coast', type: 'Area / Sector', lat: 24.8224, lng: 66.9765 },
    ];

    return [...localAreas, ...extraKarachiStreets];
  }

  const matchedKey = Object.keys(CITY_AREA_SEEDS).find(
    (k) => normalizedCity === k || normalizedCity.includes(k)
  );
  if (matchedKey) {
    return CITY_AREA_SEEDS[matchedKey].map((seed, idx) => ({
      id: `${matchedKey}-${idx}`,
      label: seed.label,
      type: seed.type,
      lat: Number((baseLat + (seed.dLat || 0)).toFixed(4)),
      lng: Number((baseLng + (seed.dLng || 0)).toFixed(4)),
    }));
  }

  return buildGenericAreasForCity(cityName, countryCode, baseLat, baseLng);
}

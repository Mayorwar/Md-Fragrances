export interface NigerianStateDelivery {
  state: string;
  zone: string;
  fee: number;
  estimatedDays: string;
}

export const NIGERIAN_STATES_DEFAULT: NigerianStateDelivery[] = [
  // South West (Lagos & neighboring)
  { state: "Lagos", zone: "South West (Hub)", fee: 2500, estimatedDays: "1-2 business days" },
  { state: "Ogun", zone: "South West", fee: 3500, estimatedDays: "2-3 business days" },
  { state: "Oyo", zone: "South West", fee: 3500, estimatedDays: "2-3 business days" },
  { state: "Osun", zone: "South West", fee: 4000, estimatedDays: "2-4 business days" },
  { state: "Ondo", zone: "South West", fee: 4000, estimatedDays: "2-4 business days" },
  { state: "Ekiti", zone: "South West", fee: 4000, estimatedDays: "2-4 business days" },

  // Federal Capital Territory
  { state: "Abuja (FCT)", zone: "North Central (Capital)", fee: 4000, estimatedDays: "2-3 business days" },

  // North Central
  { state: "Kwara", zone: "North Central", fee: 4500, estimatedDays: "3-5 business days" },
  { state: "Kogi", zone: "North Central", fee: 4500, estimatedDays: "3-5 business days" },
  { state: "Niger", zone: "North Central", fee: 4500, estimatedDays: "3-5 business days" },
  { state: "Benue", zone: "North Central", fee: 5000, estimatedDays: "3-5 business days" },
  { state: "Nasarawa", zone: "North Central", fee: 4500, estimatedDays: "3-5 business days" },
  { state: "Plateau", zone: "North Central", fee: 5000, estimatedDays: "3-5 business days" },

  // South South
  { state: "Rivers", zone: "South South", fee: 4500, estimatedDays: "2-4 business days" },
  { state: "Delta", zone: "South South", fee: 4500, estimatedDays: "2-4 business days" },
  { state: "Edo", zone: "South South", fee: 4000, estimatedDays: "2-4 business days" },
  { state: "Akwa Ibom", zone: "South South", fee: 5000, estimatedDays: "3-5 business days" },
  { state: "Cross River", zone: "South South", fee: 5000, estimatedDays: "3-5 business days" },
  { state: "Bayelsa", zone: "South South", fee: 5000, estimatedDays: "3-5 business days" },

  // South East
  { state: "Anambra", zone: "South East", fee: 4500, estimatedDays: "2-4 business days" },
  { state: "Enugu", zone: "South East", fee: 4500, estimatedDays: "2-4 business days" },
  { state: "Imo", zone: "South East", fee: 4500, estimatedDays: "2-4 business days" },
  { state: "Abia", zone: "South East", fee: 4500, estimatedDays: "2-4 business days" },
  { state: "Ebonyi", zone: "South East", fee: 5000, estimatedDays: "3-5 business days" },

  // North West
  { state: "Kaduna", zone: "North West", fee: 5000, estimatedDays: "3-5 business days" },
  { state: "Kano", zone: "North West", fee: 5000, estimatedDays: "3-5 business days" },
  { state: "Katsina", zone: "North West", fee: 5500, estimatedDays: "4-6 business days" },
  { state: "Kebbi", zone: "North West", fee: 6000, estimatedDays: "4-6 business days" },
  { state: "Sokoto", zone: "North West", fee: 6000, estimatedDays: "4-6 business days" },
  { state: "Jigawa", zone: "North West", fee: 6000, estimatedDays: "4-6 business days" },
  { state: "Zamfara", zone: "North West", fee: 6000, estimatedDays: "4-6 business days" },

  // North East
  { state: "Bauchi", zone: "North East", fee: 6000, estimatedDays: "4-6 business days" },
  { state: "Gombe", zone: "North East", fee: 6000, estimatedDays: "4-6 business days" },
  { state: "Taraba", zone: "North East", fee: 6500, estimatedDays: "4-6 business days" },
  { state: "Adamawa", zone: "North East", fee: 6500, estimatedDays: "4-6 business days" },
  { state: "Borno", zone: "North East", fee: 7000, estimatedDays: "5-7 business days" },
  { state: "Yobe", zone: "North East", fee: 7000, estimatedDays: "5-7 business days" },
];

export function getDeliveryFeeForState(stateName: string): number {
  const match = NIGERIAN_STATES_DEFAULT.find(
    (s) => s.state.toLowerCase() === stateName.trim().toLowerCase()
  );
  return match ? match.fee : 4500;
}

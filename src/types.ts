export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  whatsapp: string;
  instagram?: string;
  avatarUrl?: string;
  companyName: string;
  profession?: string;
  defaultPixKey?: string;
  defaultPixName?: string;
  isAdmin: boolean;
  isSubscribed: boolean;
  isActive?: boolean;
}

export interface Client {
  id: string;
  userId: string;
  name: string;
  phone: string;
  address: string;
  email?: string;
  budgetsCount?: number;
  totalSpent?: number;
}

export interface CalculationResult {
  id: string;
  type: string;
  clientName: string;
  totalValue: number;
  profit: number;
  date: string;
  materials: { name: string; quantity: number; unit: string }[];
}

export type AppView = 
  | 'splash' 
  | 'landing' 
  | 'auth' 
  | 'payment' 
  | 'dashboard' 
  | 'calculators' 
  | 'calc_detail'
  | 'all_budgets'
  | 'multi_service_calc'
  | 'clients' 
  | 'pdf_preview' 
  | 'profile' 
  | 'admin'
  | 'demo'
  | 'agenda'
  | 'shopping';

export interface Budget {
  id: string;
  userId: string;
  clientId?: string;
  clientName: string;
  clientPhone?: string;
  professionalName?: string;
  professionalEmail?: string;
  professionalPhone?: string;
  professionalJob?: string;
  serviceType: string;
  totalValue: number;
  subtotal?: number;
  discount?: number;
  extraValue?: number;
  pixKey?: string;
  pixName?: string;
  date: string;
  status: 'Pendente' | 'Pago' | 'Cancelado' | 'Concluído';
  details?: {
    width?: number;
    length?: number;
    quantity?: number;
    unit?: string;
    matPrice?: number;
    laborPrice?: number;
    totalMat?: number;
    totalLabor?: number;
  };
}

export interface Appointment {
  id: string;
  userId: string;
  date: string;
  time: string;
  reason: string;
  status: 'Pendente' | 'Concluído' | 'Cancelado';
}

export interface ShoppingItem {
  id: string;
  userId: string;
  productName: string;
  price: number;
  deadline: string;
  status: 'Pendente' | 'Comprado' | 'Cancelado';
}

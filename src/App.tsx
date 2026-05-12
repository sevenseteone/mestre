import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calculator, 
  Users, 
  FileText, 
  User as UserIcon, 
  Home, 
  TrendingUp, 
  ChevronRight, 
  LayoutDashboard, 
  ShieldCheck,
  CheckCircle2,
  Download,
  Plus,
  ArrowLeft,
  Search,
  Settings,
  CreditCard,
  LogOut,
  BarChart3,
  Check,
  Clock,
  Trash2,
  UserPlus,
  Smartphone,
  Mail,
  Lock,
  ChevronLeft,
  Copy,
  X,
  PlusCircle,
  Briefcase,
  MessageCircle,
  Send,
  Calendar,
  ShoppingBag,
  Package,
  DollarSign,
  Eye,
  EyeOff,
  Users as UsersIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, formatCurrency } from './lib/utils';
import { AppView, User, Client, Budget, Appointment, ShoppingItem } from './types';

// --- UTILS / HELPERS ---

const capitalizeName = (name: string) => {
  return name
    .split(' ')
    .map(word => {
      if (word.length === 0) return '';
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
};

const formatWhatsApp = (value: string) => {
  const numbers = value.replace(/\D/g, '').slice(0, 11);
  if (numbers.length <= 2) return numbers;
  if (numbers.length <= 7) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
  return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
};
import { 
  AreaChart, 
  Area, 
  Tooltip, 
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { jsPDF } from 'jspdf';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  onSnapshot, 
  query, 
  where, 
  deleteDoc,
  getDocFromServer
} from 'firebase/firestore';
import { db, auth } from './lib/firebase';

const googleProvider = new GoogleAuthProvider();

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}


// --- CONFIGURAÇÕES E DADOS INICIAIS ---
const PROFESSIONS = [
  'Gesseiro',
  'Pedreiro',
  'Pintor',
  'Eletricista',
  'Encanador',
  'Azulejista',
  'Marceneiro',
  'Serralheiro',
  'Vidraceiro',
  'Ar-condicionado'
];

const CALCULATORS = [
  // GESSEIRO
  { id: 'drywall', name: 'Drywall / Paredes', type: 'area', description: 'Placas e estruturas', icon: <LayoutDashboard size={20} />, professions: ['Gesseiro'] },
  { id: 'forro', name: 'Forro de Gesso', type: 'area', description: 'Placas ou gesso liso', icon: <Home size={20} />, professions: ['Gesseiro'] },
  { id: 'sanca', name: 'Sanca Iluminada', type: 'linear', description: 'Acabamento decorativo', icon: <TrendingUp size={20} />, professions: ['Gesseiro'] },
  { id: 'parede3d', name: 'Placas 3D', type: 'area', description: 'Revestimento decorativo', icon: <Calculator size={20} />, professions: ['Gesseiro'] },

  // PEDREIRO
  { id: 'alvenaria', name: 'Alvenaria / Tijolos', type: 'area', description: 'Levantamento de paredes', icon: <LayoutDashboard size={20} />, professions: ['Pedreiro'] },
  { id: 'reboco', name: 'Reboco / Emboço', type: 'area', description: 'Acabamento de paredes', icon: <TrendingUp size={20} />, professions: ['Pedreiro'] },
  { id: 'contrapiso', name: 'Contra-piso', type: 'area', description: 'Nivelamento de solo', icon: <Plus size={20} />, professions: ['Pedreiro'] },

  // PINTOR
  { id: 'pintura', name: 'Pintura Simples', type: 'area', description: 'Paredes e tetos', icon: <Home size={20} />, professions: ['Pintor'] },
  { id: 'massa_corrida', name: 'Massa Corrida', type: 'area', description: 'Lixamento e nivelamento', icon: <TrendingUp size={20} />, professions: ['Pintor'] },
  { id: 'textura', name: 'Texturas / Grafiato', type: 'area', description: 'Acabamentos especiais', icon: <LayoutDashboard size={20} />, professions: ['Pintor'] },

  // ELETRICISTA / ENCANADOR
  { id: 'pontos_eletricos', name: 'Pontos de Luz/Tomada', type: 'linear', description: 'Instalações e fiação', icon: <TrendingUp size={20} />, professions: ['Eletricista', 'Encanador'] },
  { id: 'infraestrutura', name: 'Tubulações / Infra', type: 'linear', description: 'Passagem de cabos/canos', icon: <Plus size={20} />, professions: ['Eletricista', 'Encanador', 'Ar-condicionado'] },

  // AZULEJISTA
  { id: 'porcelanato', name: 'Porcelanato / Piso', type: 'area', description: 'Grandes formatos e cortes', icon: <LayoutDashboard size={20} />, professions: ['Azulejista'] },
  { id: 'azulejo', name: 'Azulejos / Cozinha', type: 'area', description: 'Revestimentos verticais', icon: <Plus size={20} />, professions: ['Azulejista'] },

  // MARCENEIRO / SERRALHEIRO / VIDRACEIRO
  { id: 'projeto_medida', name: 'Projeto sob Medida', type: 'area', description: 'Cálculo por face/área', icon: <LayoutDashboard size={20} />, professions: ['Marceneiro', 'Serralheiro', 'Vidraceiro'] },
  { id: 'metragem_linear', name: 'Perfil / Estrutura', type: 'linear', description: 'Cálculo por barra/perfil', icon: <TrendingUp size={20} />, professions: ['Marceneiro', 'Serralheiro', 'Vidraceiro'] },

  // GERAL PARA TODOS
  { id: 'materiais_generico', name: 'Cálculo de Área Geral', type: 'area', description: 'Metragem quadrada (m²)', icon: <Briefcase size={20} />, professions: PROFESSIONS },
  { id: 'linear_generico', name: 'Cálculo Linear Geral', type: 'linear', description: 'Metragem linear (m)', icon: <ShieldCheck size={20} />, professions: PROFESSIONS },
];

const INITIAL_CLIENTS: Client[] = [];

const INITIAL_BUDGETS: Budget[] = [];

// --- COMPONENTES ATÔMICOS ---

const GlassCard = ({ children, className, onClick }: { children: React.ReactNode; className?: string; onClick?: () => void; key?: React.Key }) => (
  <motion.div 
    whileHover={onClick ? { scale: 1.01 } : {}}
    whileTap={onClick ? { scale: 0.98 } : {}}
    onClick={onClick}
    className={cn("glass rounded-3xl p-6 border border-white/5 shadow-2xl relative overflow-hidden", className)}
  >
    {children}
  </motion.div>
);

const PremiumButton = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className,
  fullWidth = false,
  disabled = false
}: { 
  children: React.Key | React.ReactElement | React.ReactNode; 
  onClick?: () => void; 
  variant?: 'primary' | 'secondary' | 'purple' | 'outline' | 'danger'; 
  className?: string;
  fullWidth?: boolean;
  disabled?: boolean;
}) => {
  const variants = {
    primary: "bg-accent-blue text-primary-dark font-bold shadow-[0_10px_30px_rgba(30,200,255,0.3)]",
    secondary: "bg-mid-blue text-white font-semibold shadow-lg",
    purple: "bg-purple-main text-white font-bold shadow-[0_10px_30px_rgba(106,60,255,0.3)]",
    outline: "border border-white/10 text-white hover:bg-white/5 shadow-lg",
    danger: "bg-red-500/10 text-red-500 border border-red-500/20 font-bold shadow-lg"
  };

  return (
    <motion.button
      whileHover={!disabled ? { scale: 1.02, y: -2, boxShadow: "0 20px 40px rgba(0,0,0,0.4)" } : {}}
      whileTap={!disabled ? { scale: 0.98 } : {}}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "py-4 px-6 rounded-2xl transition-all duration-300 text-center flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        fullWidth && "w-full",
        className
      )}
    >
      {children}
    </motion.button>
  );
};

const InputField = ({ label, icon: Icon, isPassword, ...props }: any) => {
  const [show, setShow] = useState(false);
  const type = isPassword ? (show ? 'text' : 'password') : props.type;

  return (
    <div className="space-y-1.5 w-full">
      {label && <label className="text-[10px] text-gray-text uppercase font-bold tracking-widest ml-1">{label}</label>}
      <div className="relative group">
        {Icon && <Icon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-text group-focus-within:text-accent-blue transition-colors" />}
        <input 
          {...props} 
          type={type}
          className={cn(
            "w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-4 focus:outline-none focus:border-accent-blue/50 transition-all text-sm pr-12",
            Icon && "pl-12"
          )} 
        />
        {isPassword && (
          <button 
            type="button"
            onClick={() => setShow(!show)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-text hover:text-white transition-colors"
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
    </div>
  );
};

// --- APLICAÇÃO PRINCIPAL ---

export default function App() {
  const [view, setView] = useState<AppView>('splash');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [pendingRegistration, setPendingRegistration] = useState<any>(null);
  
  // Persistência de Dados
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('mestreapp_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [clients, setClients] = useState<Client[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [registeredUsers, setRegisteredUsers] = useState<User[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>([]);
  const [appSettings, setAppSettings] = useState<{
    registrationPixKey: string;
    registrationPixName: string;
    registrationPrice: number;
  }>({
    registrationPixKey: '00020126580014BR.GOV.BCB.PIX0114SUA_CHAVE_AQUI520400005303986540511.495802BR5913NOME_VENDEDOR6008BRASILIA62070503***6304ABCD',
    registrationPixName: 'MestreApp Oficial',
    registrationPrice: 11.49
  });

  const [selectedCalc, setSelectedCalc] = useState<string | null>(null);
  const [selectedBudget, setSelectedBudget] = useState<Budget | null>(null);

  // CRITICAL CONSTRAINT: Test connection on boot
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    }
    testConnection();
  }, []);

  // Firebase Auth & Profile Sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Find existing user profile
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        
        if (userDoc.exists()) {
          const profile = userDoc.data() as User;
          setUser(profile);
          localStorage.setItem('mestreapp_user', JSON.stringify(profile));
          if (profile.isAdmin) setView('admin');
          else if (view === 'auth' || view === 'splash') setView('dashboard');
        } else {
          // If profile doesn't exist but we have a local user, maybe migrate or create
          if (user && user.id !== firebaseUser.uid) {
             const migrated = { ...user, id: firebaseUser.uid };
             await setDoc(doc(db, 'users', firebaseUser.uid), migrated);
             setUser(migrated);
             localStorage.setItem('mestreapp_user', JSON.stringify(migrated));
          }
        }
      } else {
        // Optional: clear user state if logged out
        // setUser(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Firebase Synchronization
  useEffect(() => {
    // Listen for global settings
    const unsubSettings = onSnapshot(doc(db, 'settings', 'config'), (snapshot) => {
      if (snapshot.exists()) {
        setAppSettings(snapshot.data() as any);
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, 'settings/config'));

    if (!user) {
      setClients([]);
      setBudgets([]);
      setAppointments([]);
      setShoppingItems([]);
      return;
    }

    // Admin-only global users list
    let unsubUsers = () => {};
    if (user.isAdmin) {
      unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
        const usersList = snapshot.docs.map(doc => doc.data() as User);
        setRegisteredUsers(usersList);
      }, (error) => console.warn('Users list failed:', error));
    }

    // Auth-restricted listeners
    const qClients = query(collection(db, 'clients'), where('userId', '==', user.id));
    const unsubClients = onSnapshot(qClients, (snapshot) => {
      setClients(snapshot.docs.map(doc => doc.data() as Client));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'clients'));

    const qBudgets = query(collection(db, 'budgets'), where('userId', '==', user.id));
    const unsubBudgets = onSnapshot(qBudgets, (snapshot) => {
      setBudgets(snapshot.docs.map(doc => doc.data() as Budget));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'budgets'));

    const qAppointments = query(collection(db, 'appointments'), where('userId', '==', user.id));
    const unsubAppointments = onSnapshot(qAppointments, (snapshot) => {
      setAppointments(snapshot.docs.map(doc => doc.data() as Appointment));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'appointments'));

    const qShopping = query(collection(db, 'shopping'), where('userId', '==', user.id));
    const unsubShopping = onSnapshot(qShopping, (snapshot) => {
      setShoppingItems(snapshot.docs.map(doc => doc.data() as ShoppingItem));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'shopping'));

    return () => {
      unsubSettings();
      unsubUsers();
      unsubClients();
      unsubBudgets();
      unsubAppointments();
      unsubShopping();
    };
  }, [user?.id]);

  // SplashScreen Timer
  useEffect(() => {
    if (view === 'splash') {
      const timer = setTimeout(() => {
        if (user) {
          if (user.isAdmin) setView('admin');
          else setView('dashboard');
        } else {
          setView('landing');
        }
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [view, user]);

  // Métricas de Negócio Reais
  const myBudgets = useMemo(() => {
    if (!user) return [];
    return budgets.filter(b => b.userId === user.id);
  }, [budgets, user]);

  const myClients = useMemo(() => {
    if (!user) return [];
    return clients.filter(c => c.userId === user.id);
  }, [clients, user]);

  const stats = useMemo(() => {
    const total = myBudgets.length;
    const revenue = myBudgets
      .filter(b => b.status === 'Pago' || b.status === 'Concluído')
      .reduce((acc, curr) => acc + curr.totalValue, 0);
    const pendingCount = myBudgets.filter(b => b.status === 'Pendente').length;
    const paidValue = revenue;
    
    // Agrupar orçamentos por data para o gráfico (últimos 10 orçamentos)
    let chartData = myBudgets
      .slice()
      .reverse()
      .slice(0, 10)
      .reverse()
      .map(b => ({
        name: b.date.split('/')[0] + '/' + b.date.split('/')[1],
        v: b.totalValue
      }));

    // Se houver apenas 1 dado, adicione um ponto zero inicial para criar uma linha/área
    if (chartData.length === 1) {
      chartData = [{ name: '', v: 0 }, ...chartData];
    }

    // Se não houver dados, mostrar um placeholder amigável
    const displayChartData = chartData.length > 0 ? chartData : [
      { name: 'Jan', v: 400 },
      { name: 'Fev', v: 900 },
      { name: 'Mar', v: 600 },
      { name: 'Abr', v: 1100 }
    ];
    
    return { total, revenue, pendingCount, paidValue, displayChartData };
  }, [myBudgets]);

  // --- LOGIC FUNCTIONS ---

  const handleLogout = () => {
    setUser(null);
    setView('landing');
  };

  const removeBudget = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'budgets', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `budgets/${id}`);
    }
  };

  const toggleBudgetStatus = async (id: string) => {
    const budget = budgets.find(b => b.id === id);
    if (!budget) return;
    try {
      await setDoc(doc(db, 'budgets', id), {
        ...budget,
        status: budget.status === 'Pago' ? 'Pendente' : 'Pago'
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `budgets/${id}`);
    }
  };

  const removeClient = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'clients', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `clients/${id}`);
    }
  };

  // --- TELAS / VIEWS ---

  const SplashScreen = () => (
    <div className="fixed inset-0 bg-primary-dark flex flex-col items-center justify-center z-50 overflow-hidden">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8 }}
        className="relative"
      >
        <div className="w-24 h-24 bg-accent-blue rounded-[2.5rem] rotate-12 flex items-center justify-center neon-glow-blue relative z-10">
          <Calculator size={48} className="text-primary-dark -rotate-12" />
        </div>
        <div className="absolute -inset-8 bg-accent-blue/20 blur-3xl rounded-full" />
      </motion.div>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-8 text-center"
      >
        <h1 className="text-4xl font-display font-bold tracking-tighter">Mestre<span className="text-accent-blue">App</span></h1>
        <p className="text-gray-text mt-2 tracking-widest text-[10px] uppercase font-bold opacity-50">Sua Oficina Digital Premium</p>
      </motion.div>
    </div>
  );

  const LandingPage = () => (
    <div className="min-h-screen px-6 pb-20 pt-10 bg-radial-[at_top] from-accent-blue/10 to-transparent flex flex-col items-center">
      <motion.div 
        initial={{ opacity: 0, y: 10 }} 
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm flex flex-col items-center text-center"
      >
        <h1 className="text-4xl font-display font-bold tracking-tighter mb-12">Mestre<span className="text-accent-blue">App</span></h1>

        <div className="glass px-4 py-1.5 rounded-full border border-white/10 text-[10px] font-bold text-accent-blue mb-10 inline-flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse" />
          SISTEMA PROFISSIONAL v2.0
        </div>

        <h2 className="text-5xl font-display font-bold tracking-tighter leading-[0.9] mb-6">
          Chega de <span className="text-accent-blue">Perder</span><br/>
          Dinheiro nos Cálculos.
        </h2>
        
        <p className="text-gray-text mb-12 text-lg leading-relaxed max-w-[300px]">
          O software definitivo para profissionais que querem escalar e profissionalizar o negócio.
        </p>

        <div className="space-y-4 w-full mb-16">
          <PremiumButton fullWidth onClick={() => { setView('auth'); setAuthMode('register'); }}>
             COMEÇAR AGORA POR {formatCurrency(appSettings.registrationPrice)}
          </PremiumButton>
          <div className="grid grid-cols-2 gap-3">
             <PremiumButton fullWidth variant="outline" onClick={() => setView('demo')} className="text-xs uppercase tracking-widest font-bold">VER DEMO</PremiumButton>
             <PremiumButton fullWidth variant="outline" onClick={() => { setView('auth'); setAuthMode('login'); }} className="text-xs uppercase tracking-widest font-bold">ENTRAR</PremiumButton>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 w-full">
           <div className="text-left p-5 glass rounded-3xl border-white/5">
             <div className="w-10 h-10 bg-accent-blue/10 rounded-2xl flex items-center justify-center text-accent-blue mb-4">
                <FileText size={20} />
             </div>
             <p className="font-bold text-sm mb-1">PDF Automático</p>
             <p className="text-[10px] text-gray-text font-medium leading-tight">Orçamentos prontos para enviar via WhatsApp.</p>
           </div>
           <div className="text-left p-5 glass rounded-3xl border-white/5">
             <div className="w-10 h-10 bg-purple-main/10 rounded-2xl flex items-center justify-center text-purple-main mb-4">
                <BarChart3 size={20} />
             </div>
             <p className="font-bold text-sm mb-1">Gestão Pro</p>
             <p className="text-[10px] text-gray-text font-medium leading-tight">Controle de lucros e clientes em tempo real.</p>
           </div>
        </div>

        <p className="mt-12 text-[9px] text-gray-text uppercase font-bold tracking-[0.2em] opacity-40">
           Assinatura Vitalícia • Sem Mensalidades
        </p>
      </motion.div>
    </div>
  );

  const AuthPage = () => {
    const isLogin = authMode === 'login';
    const setIsLogin = (val: boolean) => setAuthMode(val ? 'login' : 'register');
    const [formData, setFormData] = useState({ name: '', email: '', whatsapp: '', pass: '', profession: 'Gesseiro' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleGoogleAuth = async () => {
      setLoading(true);
      setError('');
      try {
        const result = await signInWithPopup(auth, googleProvider);
        const userDoc = await getDoc(doc(db, 'users', result.user.uid));
        if (!userDoc.exists()) {
           const newUser: User = {
             id: result.user.uid,
             name: result.user.displayName || 'Usuário Google',
             email: result.user.email || '',
             whatsapp: '',
             companyName: result.user.displayName || 'Minha Empresa',
             profession: 'Gesseiro',
             isAdmin: false,
             isSubscribed: false,
             isActive: true
           };
           await setDoc(doc(db, 'users', result.user.uid), newUser);
           setUser(newUser);
        }
      } catch (err: any) {
        setError('Erro Google: ' + err.message);
      } finally {
        setLoading(false);
      }
    };

    const handleAuth = async () => {
      if (!formData.email || !formData.pass) {
        setError('Preencha os campos obrigatórios');
        return;
      }

      if (!formData.email.includes('@')) {
        setError('E-mail inválido');
        return;
      }

      setLoading(true);
      setError('');
      try {
        if (isLogin) {
          await signInWithEmailAndPassword(auth, formData.email, formData.pass);
        } else {
          if (!formData.name || !formData.whatsapp) {
            setError('Preencha todos os campos');
            setLoading(false);
            return;
          }
          setPendingRegistration(formData);
          setView('payment');
        }
      } catch (err: any) {
        setError('Credenciais inválidas ou erro no acesso.');
      } finally {
        setLoading(false);
      }
    };

    return (
      <div className="min-h-screen px-6 pt-12 flex flex-col">
        <motion.button 
          whileHover={{ scale: 1.1, backgroundColor: "rgba(255,255,255,0.1)" }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setView('landing')} 
          className="w-10 h-10 rounded-xl glass flex items-center justify-center mb-8 shadow-xl"
        >
          <ChevronLeft size={20} />
        </motion.button>

        <h2 className="text-4xl font-display font-bold mb-2">{isLogin ? 'Bem-vindo de volta' : 'Nova Conta Pro'}</h2>
        <p className="text-gray-text mb-8">{isLogin ? 'Entre para gerenciar seus lucros.' : 'O primeiro passo para o sucesso.'}</p>

        <div className="space-y-4 mb-8">
           <PremiumButton fullWidth variant="outline" onClick={handleGoogleAuth} disabled={loading} className="py-4 border-white/10">
              <img src="https://www.google.com/favicon.ico" className="w-4 h-4 mr-2" alt="google" />
              {isLogin ? 'ENTRAR COM GOOGLE' : 'CRIAR COM GOOGLE'}
           </PremiumButton>
           
           <div className="flex items-center gap-4 text-[10px] text-gray-text font-bold tracking-widest px-2">
             <div className="flex-grow h-px bg-white/10" />
             OU COM E-MAIL
             <div className="flex-grow h-px bg-white/10" />
           </div>
        </div>

        <div className="space-y-4 flex-grow">
          {error && <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-bold">{error}</div>}
          
          {!isLogin && (
            <InputField 
              label="Nome Completo" 
              icon={Users} 
              placeholder="Ex: João da Silva" 
              value={formData.name}
              onChange={(e: any) => setFormData({...formData, name: capitalizeName(e.target.value)})}
            />
          )}

          {!isLogin && (
            <InputField 
              label="WhatsApp" 
              icon={Smartphone} 
              placeholder="(00) 00000-0000" 
              value={formData.whatsapp}
              onChange={(e: any) => setFormData({...formData, whatsapp: formatWhatsApp(e.target.value)})}
            />
          )}

          {!isLogin && (
            <div className="space-y-1.5 w-full">
              <label className="text-[10px] text-gray-text uppercase font-bold tracking-widest ml-1">Profissão / Cargo</label>
              <div className="relative group">
                <Briefcase size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-text group-focus-within:text-accent-blue transition-colors" />
                <select 
                  value={formData.profession}
                  onChange={(e) => setFormData({...formData, profession: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-accent-blue/50 transition-all text-sm appearance-none text-white overflow-hidden"
                >
                  {PROFESSIONS.map(p => (
                    <option key={p} value={p} className="bg-primary-dark text-white">{p}</option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-text">
                  <ChevronRight size={16} className="rotate-90" />
                </div>
              </div>
            </div>
          )}

          <InputField 
            label="E-mail" 
            icon={Mail} 
            type="email"
            placeholder="contato@exemplo.com" 
            value={formData.email}
            onChange={(e: any) => setFormData({...formData, email: e.target.value})}
          />

          <InputField 
            label="Senha Administrativa" 
            icon={Lock} 
            isPassword
            placeholder="••••••••" 
            value={formData.pass}
            onChange={(e: any) => setFormData({...formData, pass: e.target.value})}
          />
        </div>

        <div className="py-12 space-y-4">
           <PremiumButton fullWidth onClick={handleAuth} disabled={loading}>
             {loading ? 'PROCESSANDO...' : (isLogin ? 'ENTRAR NO PAINEL' : 'AVANÇAR PARA PAGAMENTO')}
           </PremiumButton>
           <button 
             onClick={() => setIsLogin(!isLogin)} 
             className="w-full text-center text-sm text-gray-text uppercase tracking-widest font-bold opacity-50"
             disabled={loading}
           >
             {isLogin ? 'Não tem conta? Criar Agora' : 'Já tem conta? Entrar'}
           </button>
        </div>
      </div>
    );
  };

  const PaymentPage = () => {
    const [showPix, setShowPix] = React.useState(false);
    const [copied, setCopied] = React.useState(false);
    const [isChecking, setIsChecking] = React.useState(false);
    
    // Configurações do PIX dinâmicas vindas do Admin
    const PIX_KEY = appSettings.registrationPixKey;
    const PIX_QR_CODE_URL = "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=" + encodeURIComponent(PIX_KEY);

    const handleCopyPix = () => {
      navigator.clipboard.writeText(PIX_KEY);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    const handleConfirmPayment = async () => {
      setIsChecking(true);
      
      // Simula checagem de pagamento por 4 segundos
      setTimeout(async () => {
        setIsChecking(false);
        // Libera o acesso para o usuário atual
        if (pendingRegistration) {
          try {
            // Create real Firebase Auth account
            const result = await createUserWithEmailAndPassword(auth, pendingRegistration.email, pendingRegistration.pass);
            const userId = result.user.uid;
            
            const newUser: User = {
                id: userId,
                name: pendingRegistration.name,
                email: pendingRegistration.email,
                password: pendingRegistration.pass,
                whatsapp: pendingRegistration.whatsapp,
                companyName: pendingRegistration.name + ' ' + pendingRegistration.profession,
                profession: pendingRegistration.profession,
                isAdmin: false,
                isSubscribed: true,
                isActive: true
            };
            
            await setDoc(doc(db, 'users', userId), newUser);
            setUser(newUser);
            setPendingRegistration(null);
            setView('dashboard');
          } catch (error: any) {
            alert('Erro ao criar conta: ' + error.message);
            // handleFirestoreError(error, OperationType.WRITE, `users`);
          }
        } else if (user) {
          const updatedUser = { ...user, isSubscribed: true, isActive: true };
          try {
            await setDoc(doc(db, 'users', user.id), updatedUser);
            setUser(updatedUser);
            setView('dashboard');
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, `users/${user.id}`);
          }
        } else {
          // Fallback
          const userId = Math.random().toString(36).substr(2, 9);
          const newUser: User = {
              id: userId,
              name: 'Profissional VIP',
              email: 'vip@profissional.com',
              password: '123',
              whatsapp: '11999999999',
              companyName: 'Minha Empresa de Construção',
              profession: 'Pedreiro',
              isAdmin: false,
              isSubscribed: true,
              isActive: true
          };
          try {
            await setDoc(doc(db, 'users', userId), newUser);
            setUser(newUser);
            setView('dashboard');
          } catch (error) {
             handleFirestoreError(error, OperationType.WRITE, `users/${userId}`);
          }
        }
      }, 4000);
    };

    if (isChecking) {
      return (
          <div className="min-h-screen bg-primary-dark flex flex-col items-center justify-center p-8 text-center">
              <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="relative mb-8"
              >
                  <div className="w-24 h-24 border-4 border-accent-blue/20 border-t-accent-blue rounded-full animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center">
                      <DollarSign className="text-accent-blue animate-pulse" size={32} />
                  </div>
              </motion.div>
              <motion.div
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
              >
                  <h2 className="text-2xl font-display font-bold mb-2">Validando Pagamento</h2>
                  <p className="text-gray-text text-sm">Aguarde um instante enquanto confirmamos seu PIX...</p>
              </motion.div>
              
              <div className="mt-12 w-full max-w-[200px] bg-white/5 h-1.5 rounded-full overflow-hidden">
                  <motion.div 
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 4, ease: "linear" }}
                      className="h-full bg-accent-blue"
                  />
              </div>
          </div>
      );
    }

    if (showPix) {
      return (
        <div className="min-h-screen px-6 pt-12 flex flex-col items-center">
           <div className="w-full">
             <motion.button 
               whileHover={{ scale: 1.1, backgroundColor: "rgba(255,255,255,0.1)" }}
               whileTap={{ scale: 0.9 }}
               onClick={() => setShowPix(false)} 
               className="w-10 h-10 rounded-xl glass flex items-center justify-center mb-8 shadow-xl"
             >
                <ChevronLeft size={20} />
             </motion.button>
           </div>

           <h2 className="text-3xl font-display font-bold text-center mb-4">Pagamento <span className="text-accent-blue">PIX</span></h2>
           <p className="text-gray-text text-center text-xs mb-8">Escaneie o código ou use o Copia e Cola para ativar sua conta vitalícia.</p>
           
           <div className="glass p-6 rounded-[2.5rem] border border-white/10 shadow-2xl mb-8 w-full max-w-[280px] mx-auto flex flex-col items-center">
              <div className="bg-white p-3 rounded-2xl mb-6 shadow-[0_0_50px_rgba(30,200,255,0.2)]">
                 <img src={PIX_QR_CODE_URL} alt="QR Code PIX" className="w-full h-full" />
              </div>
              
              <div className="w-full space-y-4">
                 <div className="p-3 bg-white/5 rounded-xl border border-white/5 text-[9px] font-mono break-all text-gray-text h-16 overflow-y-auto leading-relaxed">
                    {PIX_KEY}
                 </div>
                 
                 <PremiumButton 
                    fullWidth 
                    variant="outline" 
                    onClick={handleCopyPix} 
                    className={cn(
                        "flex items-center justify-center gap-2 text-[10px] transition-all duration-300",
                        copied ? "border-green-500/50 text-green-400 bg-green-500/10 shadow-[0_0_20px_rgba(34,197,94,0.2)]" : ""
                    )}
                 >
                    <AnimatePresence mode="wait">
                        {copied ? (
                            <motion.div
                                key="check"
                                initial={{ scale: 0.5, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.5, opacity: 0 }}
                                className="flex items-center gap-2"
                            >
                                <Check size={14} /> COPIADO!
                            </motion.div>
                        ) : (
                            <motion.div
                                key="copy"
                                initial={{ scale: 0.5, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.5, opacity: 0 }}
                                className="flex items-center gap-2"
                            >
                                <Copy size={14} /> COPIAR CHAVE PIX
                            </motion.div>
                        )}
                    </AnimatePresence>
                 </PremiumButton>
              </div>
           </div>

           <div className="w-full max-w-sm space-y-4">
              <PremiumButton fullWidth onClick={handleConfirmPayment}>
                 JÁ PAGUEI, LIBERAR ACESSO
              </PremiumButton>
              <p className="text-[9px] text-gray-text uppercase font-bold text-center tracking-widest opacity-40">
                O acesso é liberado instantaneamente
              </p>
           </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen px-6 pt-12 flex flex-col items-center">
         <div className="w-full">
           <motion.button 
             whileHover={{ scale: 1.1, backgroundColor: "rgba(255,255,255,0.1)" }}
             whileTap={{ scale: 0.9 }}
             onClick={() => setView('auth')} 
             className="w-10 h-10 rounded-xl glass flex items-center justify-center mb-8 shadow-xl"
           >
              <ChevronLeft size={20} />
           </motion.button>
         </div>

         <h2 className="text-4xl font-display font-bold text-center mb-12">Assinatura <span className="text-accent-blue">Vip</span></h2>
         
         <GlassCard className="w-full max-w-sm mb-8 border-accent-blue/30 bg-accent-blue/5">
            <p className="text-[10px] uppercase font-bold tracking-[0.2em] text-accent-blue mb-4">Plano Vitalício</p>
            <div className="flex items-baseline gap-2 mb-6">
               <span className="text-4xl font-display font-bold">R$ 11,49</span>
               <span className="text-xs text-gray-text">taxa única</span>
            </div>
            <ul className="space-y-3 mb-8">
               <li className="flex items-center gap-2 text-xs"><Check size={14} className="text-accent-blue" /> Calculadoras Ilimitadas</li>
               <li className="flex items-center gap-2 text-xs"><Check size={14} className="text-accent-blue" /> Gestão de Clientes</li>
               <li className="flex items-center gap-2 text-xs"><Check size={14} className="text-accent-blue" /> Geração de PDF Profissional</li>
               <li className="flex items-center gap-2 text-xs"><Check size={14} className="text-accent-blue" /> Acesso Vitalício</li>
            </ul>
            <PremiumButton fullWidth onClick={() => setShowPix(true)}>LIBERAR MEU ACESSO AGORA</PremiumButton>
         </GlassCard>

         <p className="text-[10px] text-gray-text uppercase font-bold text-center">Pagamento Seguro via PIX • Liberação Imediata</p>
      </div>
    );
  };

  const MainDashboard = () => {
    return (
      <div className="min-h-screen pb-32 px-6 pt-12">
        <header className="flex justify-between items-center mb-8">
            <div onClick={() => setView('profile')}>
                <p className="text-gray-text text-[10px] uppercase font-bold tracking-widest mb-1 opacity-50">Painel MestreApp</p>
                <h3 className="text-xl font-bold font-display">{user?.companyName}</h3>
            </div>
            <motion.button 
                whileHover={{ scale: 1.05, boxShadow: "0 0 20px rgba(30,200,255,0.2)" }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setView('profile')} 
                className="w-12 h-12 rounded-2xl glass relative flex items-center justify-center border border-accent-blue/30 overflow-hidden shadow-lg"
            >
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt="Profile" className="w-full h-full object-cover relative z-10" />
                ) : (
                  <>
                    <div className="absolute inset-0 bg-accent-blue/10 animate-pulse" />
                    <UserIcon size={24} className="text-accent-blue relative z-10" />
                  </>
                )}
            </motion.button>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 mb-8">
            <GlassCard className="p-5 border-white/10 bg-accent-blue/5 rounded-[2rem] hover:bg-accent-blue/10 transition-all duration-300 shadow-xl shadow-accent-blue/5">
                <div className="w-8 h-8 rounded-xl bg-accent-blue/10 flex items-center justify-center text-accent-blue mb-3">
                   <LayoutDashboard size={16} />
                </div>
                <p className="text-[10px] text-gray-text uppercase font-bold tracking-widest mb-1">Orçados</p>
                <div className="flex items-end justify-between">
                    <span className="text-3xl font-display font-bold">{stats.total}</span>
                    <span className="text-[8px] text-accent-blue font-bold px-1.5 py-0.5 rounded-full bg-accent-blue/10">+12%</span>
                </div>
            </GlassCard>
            <GlassCard className="p-5 border-white/10 bg-purple-main/5 rounded-[2rem] hover:bg-purple-main/10 transition-all duration-300 shadow-xl shadow-purple-main/5">
                <div className="w-8 h-8 rounded-xl bg-purple-main/10 flex items-center justify-center text-purple-main mb-3">
                   <TrendingUp size={16} />
                </div>
                <p className="text-[10px] text-gray-text uppercase font-bold tracking-widest mb-1">Total Pago</p>
                <p className="text-xl font-display font-bold truncate">{formatCurrency(stats.revenue).split(',')[0]}</p>
                <div className="mt-1 flex items-center gap-1 text-[8px] text-purple-main opacity-60">
                    <Check size={8} /> Sincronizado
                </div>
            </GlassCard>
        </div>

        {/* Real Chart */}
        <GlassCard className="mb-8 p-5">
           <div className="flex items-center justify-between mb-6">
              <h4 className="font-bold text-sm tracking-tight flex items-center gap-2">
                 <BarChart3 size={16} className="text-accent-blue" />
                 Evolução Financeira
              </h4>
              <div className="flex gap-1">
                 <div className="w-2 h-2 rounded-full bg-accent-blue" />
                 <div className="w-2 h-2 rounded-full bg-purple-main" />
              </div>
           </div>
           <div className="h-48 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                 <AreaChart data={stats.displayChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorV" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1EC8FF" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#1EC8FF" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis 
                       dataKey="name" 
                       hide={false} 
                       axisLine={false} 
                       tickLine={false} 
                       tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                       dy={10}
                    />
                    <YAxis hide={true} />
                    <Area 
                       type="monotone" 
                       dataKey="v" 
                       stroke="#1EC8FF" 
                       strokeWidth={3} 
                       fillOpacity={1} 
                       fill="url(#colorV)" 
                       animationDuration={1500}
                    />
                    <Tooltip 
                       content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                              return <div className="glass p-2 border border-white/10 rounded-xl text-[10px] font-bold shadow-2xl">{formatCurrency(payload[0].value as number)}</div>
                          }
                          return null;
                       }}
                    />
                 </AreaChart>
              </ResponsiveContainer>
           </div>
        </GlassCard>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-4 mb-10">
           <motion.button 
              whileHover={{ scale: 1.05, y: -5, boxShadow: "0 20px 40px rgba(30,200,255,0.2)" }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setView('calculators')}
              className="glass p-6 rounded-[2.5rem] border border-accent-blue/20 bg-accent-blue/5 flex flex-col items-center justify-center gap-3 active:scale-95 group shadow-xl shadow-accent-blue/5"
           >
              <div className="w-14 h-14 rounded-2xl bg-accent-blue/10 flex items-center justify-center text-accent-blue group-hover:scale-110 transition-all duration-500">
                 <Calculator size={32} />
              </div>
              <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-text group-hover:text-white transition-colors text-center">Nova Calculadora</span>
           </motion.button>
           
           <motion.button 
              whileHover={{ scale: 1.05, y: -5, boxShadow: "0 20px 40px rgba(106,60,255,0.2)" }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setView('clients')}
              className="glass p-6 rounded-[2.5rem] border border-purple-main/20 bg-purple-main/5 flex flex-col items-center justify-center gap-3 active:scale-95 group shadow-xl shadow-purple-main/5"
           >
              <div className="w-14 h-14 rounded-2xl bg-purple-main/10 flex items-center justify-center text-purple-main group-hover:scale-110 transition-all duration-500">
                 <Users size={32} />
              </div>
              <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-text group-hover:text-white transition-colors text-center">Meus Clientes</span>
           </motion.button>
        </div>

        {/* Recent Budgets */}
        <div className="space-y-4">
           <div className="flex items-center justify-between px-1">
              <h4 className="font-bold text-sm tracking-tight uppercase tracking-[0.2em] text-gray-text text-[10px]">Serviços Recentes</h4>
              <button onClick={() => setView('all_budgets')} className="text-[10px] font-bold text-accent-blue uppercase underline tracking-widest">Ver Tudo</button>
           </div>
           
           <AnimatePresence>
            {myBudgets.slice(0, 3).map((b) => (
                <GlassCard key={b.id} className="p-4 flex flex-col gap-4 border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center text-gray-text group-hover:text-accent-blue transition-colors">
                                <FileText size={20} />
                            </div>
                            <div>
                                <h5 className="font-bold text-sm leading-none mb-1">{b.clientName}</h5>
                                <p className="text-[10px] text-gray-text">{b.serviceType} • {b.date}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="font-display font-bold text-accent-blue">{formatCurrency(b.totalValue)}</p>
                            <button 
                                onClick={() => toggleBudgetStatus(b.id)}
                                className={cn(
                                    "text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full inline-block mt-1 cursor-pointer transition-all active:scale-90",
                                    b.status === 'Pago' ? "bg-green-400/10 text-green-400" : "bg-yellow-400/10 text-yellow-400"
                                )}
                            >
                                {b.status}
                            </button>
                        </div>
                    </div>
                    <div className="flex gap-2 border-t border-white/5 pt-3">
                        <motion.button 
                            whileHover={{ scale: 1.05, backgroundColor: "rgba(255,255,255,0.1)" }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => { setSelectedBudget(b); setView('pdf_preview'); }}
                            className="flex-1 py-3 glass rounded-xl text-[10px] font-bold uppercase tracking-widest text-accent-blue flex items-center justify-center gap-2 shadow-md"
                        >
                            <Download size={12} /> PDF
                        </motion.button>
                        <motion.button 
                            whileHover={{ scale: 1.1, backgroundColor: "rgba(239,68,68,0.1)" }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => removeBudget(b.id)}
                            className="w-10 h-10 glass rounded-xl flex items-center justify-center text-red-400 active:scale-90 transition-transform shadow-md"
                        >
                            <Trash2 size={14} />
                        </motion.button>
                    </div>
                </GlassCard>
            ))}
           </AnimatePresence>

           {myBudgets.length === 0 && (
               <div className="text-center py-8 glass rounded-3xl border-dashed border-white/10">
                   <p className="text-xs text-gray-text">Nenhum orçamento ainda.</p>
               </div>
           )}
        </div>
      </div>
    );
  };

  const CalculatorSelection = () => {
      const activeProfession = user?.profession || 'Gesseiro';
      const myCalculators = CALCULATORS.filter(c => c.professions.includes(activeProfession));

      return (
          <div className="min-h-screen px-6 pt-12 pb-32">
              <div className="flex items-center gap-4 mb-10">
                  <motion.button 
                    whileHover={{ scale: 1.1, backgroundColor: "rgba(255,255,255,0.1)" }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setView('dashboard')} 
                    className="w-10 h-10 rounded-xl glass flex items-center justify-center shadow-xl"
                  >
                      <ChevronLeft size={20} />
                  </motion.button>
                  <h2 className="text-3xl font-display font-bold">Calculadoras</h2>
              </div>

              <div className="grid grid-cols-1 gap-4">
                  {myCalculators.map(calc => (
                      <GlassCard key={calc.id} onClick={() => { setSelectedCalc(calc.id); setView('calc_detail'); }} className="p-4 flex items-center gap-4 group">
                          <div className="w-14 h-14 bg-white/5 rounded-[1.25rem] flex items-center justify-center text-accent-blue group-hover:bg-accent-blue/10 transition-colors">
                              {calc.icon}
                          </div>
                          <div className="flex-grow">
                              <h4 className="font-bold text-sm leading-none mb-1">{calc.name}</h4>
                              <p className="text-[10px] text-gray-text">{calc.description}</p>
                          </div>
                          <ChevronRight size={16} className="text-gray-text group-hover:text-white transition-colors" />
                      </GlassCard>
                  ))}

                  {myCalculators.length === 0 && (
                      <div className="text-center py-12 glass rounded-3xl border-dashed border-white/10 opacity-60">
                          <p className="text-sm text-gray-text">Em breve teremos calculadoras específicas para {activeProfession}!</p>
                      </div>
                  )}
              </div>
          </div>
      );
  };

  const CalculatorDetail = () => {
    const calc = CALCULATORS.find(c => c.id === selectedCalc) || CALCULATORS[0];
    const [inputs, setInputs] = useState({ 
        width: '', 
        length: '', 
        matPrice: '', 
        laborPrice: '',
        extraValue: '',
        discount: '',
        clientName: '',
        pixKey: user?.defaultPixKey || '',
        pixName: user?.defaultPixName || ''
    });
    const [selectedClientId, setSelectedClientId] = useState<string>('');
    const [calculatedResult, setCalculatedResult] = useState<any>(null);

    const calculate = () => {
        const w = parseFloat(inputs.width) || 0;
        const l = parseFloat(inputs.length) || 0;
        const mP = parseFloat(inputs.matPrice) || 0;
        const lP = parseFloat(inputs.laborPrice) || 0;
        const extra = parseFloat(inputs.extraValue) || 0;
        const disc = parseFloat(inputs.discount) || 0;

        const quantity = calc.type === 'area' ? (w * l) : (2 * (w + l));
        const totalMat = quantity * mP;
        const totalLabor = quantity * lP;
        const subtotal = totalMat + totalLabor;
        const grandTotal = subtotal + extra - disc;

        setCalculatedResult({
            quantity,
            totalMat,
            totalLabor,
            subtotal,
            extraValue: extra,
            discount: disc,
            grandTotal: grandTotal < 0 ? 0 : grandTotal,
            unit: calc.type === 'area' ? 'm²' : 'm'
        });
    };

    useEffect(() => {
        calculate();
    }, [inputs, selectedCalc]);

    // Update clientName when a registered client is selected
    useEffect(() => {
        if (selectedClientId) {
            const client = clients.find(c => c.id === selectedClientId);
            if (client) setInputs(prev => ({ ...prev, clientName: client.name }));
        }
    }, [selectedClientId, clients]);

    const handleSaveBudget = async () => {
        const finalClientName = inputs.clientName;
        if (!finalClientName || !user) {
            alert('Selecione ou digite um cliente');
            return;
        }

        const selectedClient = myClients.find(c => c.id === selectedClientId);
        const budgetId = Math.random().toString(36).substr(2, 9);
        
        const newBudget: Budget = {
            id: budgetId,
            userId: user.id,
            clientName: finalClientName,
            clientPhone: selectedClient?.phone || '',
            professionalName: user.name,
            professionalEmail: user.email,
            professionalPhone: user.whatsapp,
            professionalJob: user.profession || '',
            serviceType: calc.name,
            subtotal: calculatedResult.subtotal,
            extraValue: calculatedResult.extraValue,
            discount: calculatedResult.discount,
            pixKey: inputs.pixKey,
            pixName: inputs.pixName,
            totalValue: calculatedResult.grandTotal,
            date: new Date().toLocaleDateString('pt-BR'),
            status: 'Pendente',
            details: {
                width: parseFloat(inputs.width) || 0,
                length: parseFloat(inputs.length) || 0,
                quantity: calculatedResult.quantity,
                unit: calculatedResult.unit,
                matPrice: parseFloat(inputs.matPrice) || 0,
                laborPrice: parseFloat(inputs.laborPrice) || 0,
                totalMat: calculatedResult.totalMat,
                totalLabor: calculatedResult.totalLabor
            }
        };

        try {
          await setDoc(doc(db, 'budgets', budgetId), newBudget);
          setSelectedBudget(newBudget);
          setView('pdf_preview');
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `budgets/${budgetId}`);
        }
    };

    return (
        <div className="min-h-screen px-6 pt-12 pb-32">
            <div className="flex items-center gap-4 mb-8">
                <motion.button 
                    whileHover={{ scale: 1.1, backgroundColor: "rgba(255,255,255,0.1)" }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setView('calculators')} 
                    className="w-10 h-10 rounded-xl glass flex items-center justify-center shadow-xl"
                >
                    <ChevronLeft size={20} />
                </motion.button>
                <div className="w-10 h-10 bg-accent-blue/10 rounded-xl flex items-center justify-center text-accent-blue">
                    {calc.icon}
                </div>
                <h2 className="text-2xl font-display font-bold">{calc.name}</h2>
            </div>

            <div className="space-y-6">
                <div className="space-y-1.5 w-full">
                    <label className="text-[10px] text-gray-text uppercase font-bold tracking-widest ml-1">Selecionar Cliente Cadastrado</label>
                    <select 
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-4 focus:outline-none focus:border-accent-blue/50 transition-all text-sm appearance-none"
                        value={selectedClientId}
                        onChange={(e) => setSelectedClientId(e.target.value)}
                    >
                        <option value="" className="bg-primary-dark">-- Selecione um cliente --</option>
                        {myClients.map(c => (
                            <option key={c.id} value={c.id} className="bg-primary-dark">{c.name}</option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-3">
                    <div className="h-[1px] flex-grow bg-white/5"></div>
                    <span className="text-[8px] text-gray-text uppercase font-bold tracking-widest px-2">Ou digite o nome</span>
                    <div className="h-[1px] flex-grow bg-white/5"></div>
                </div>

                <InputField 
                    label="Nome do Cliente" 
                    placeholder="João da Silva..."
                    value={inputs.clientName}
                    onChange={(e: any) => {
                        setInputs({...inputs, clientName: capitalizeName(e.target.value)});
                        if (selectedClientId) setSelectedClientId('');
                    }}
                />

                <div className="grid grid-cols-2 gap-4">
                    <InputField 
                       label="Comprimento (m)" 
                       type="number" 
                       placeholder="0.00"
                       value={inputs.width}
                       onChange={(e: any) => setInputs({...inputs, width: e.target.value})}
                    />
                    <InputField 
                       label="Largura (m)" 
                       type="number" 
                       placeholder="0.00"
                       value={inputs.length}
                       onChange={(e: any) => setInputs({...inputs, length: e.target.value})}
                    />
                    <InputField 
                       label={calc.type === 'area' ? "Mat. por m²" : "Mat. por metro"} 
                       type="number" 
                       placeholder="R$ 0.00"
                       value={inputs.matPrice}
                       onChange={(e: any) => setInputs({...inputs, matPrice: e.target.value})}
                    />
                    <InputField 
                       label={calc.type === 'area' ? "Obra por m²" : "Obra por metro"} 
                       type="number" 
                       placeholder="R$ 0.00"
                       value={inputs.laborPrice}
                       onChange={(e: any) => setInputs({...inputs, laborPrice: e.target.value})}
                    />
                    <InputField 
                       label="Acréscimos (R$)" 
                       type="number" 
                       placeholder="R$ 0.00"
                       className="border-accent-blue/10"
                       value={inputs.extraValue}
                       onChange={(e: any) => setInputs({...inputs, extraValue: e.target.value})}
                    />
                    <InputField 
                       label="Desconto Geral (R$)" 
                       type="number" 
                       placeholder="R$ 0.00"
                       className="border-red-500/10 text-red-500"
                       value={inputs.discount}
                       onChange={(e: any) => setInputs({...inputs, discount: e.target.value})}
                    />
                </div>

                <div className="flex items-center gap-3">
                    <div className="h-[1px] flex-grow bg-white/5"></div>
                    <span className="text-[8px] text-gray-text uppercase font-bold tracking-widest px-2">Dados para Pagamento (Opcional)</span>
                    <div className="h-[1px] flex-grow bg-white/5"></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <InputField 
                       label="Chave PIX" 
                       placeholder="CPF, E-mail, Celular..."
                       className="border-accent-blue/10"
                       value={inputs.pixKey}
                       onChange={(e: any) => setInputs({...inputs, pixKey: e.target.value})}
                    />
                    <InputField 
                       label="Nome do Titular" 
                       placeholder="Nome completo..."
                       className="border-accent-blue/10"
                       value={inputs.pixName}
                       onChange={(e: any) => setInputs({...inputs, pixName: capitalizeName(e.target.value)})}
                    />
                </div>

                <GlassCard className="bg-accent-blue/5 border-accent-blue/20 p-8 text-center space-y-6">
                    <div>
                        <p className="text-[10px] text-gray-text font-bold uppercase tracking-widest mb-2">Total {calc.type === 'area' ? 'em Área' : 'em Perímetro'}</p>
                        <p className="text-3xl font-display font-bold">{calculatedResult?.quantity.toFixed(2)} {calculatedResult?.unit}</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-4">
                        <div className="text-left">
                            <p className="text-[8px] text-gray-text font-bold uppercase tracking-widest">Mat. Total</p>
                            <p className="text-sm font-bold text-accent-blue">{formatCurrency(calculatedResult?.totalMat || 0)}</p>
                        </div>
                        <div className="text-right">
                             <p className="text-[8px] text-gray-text font-bold uppercase tracking-widest">Obra Total</p>
                             <p className="text-sm font-bold text-purple-main">{formatCurrency(calculatedResult?.totalLabor || 0)}</p>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2 bg-white/5 p-4 rounded-2xl border border-white/5">
                        <div className="flex justify-between items-center opacity-60">
                            <p className="text-[9px] uppercase font-bold tracking-widest">Subtotal</p>
                            <p className="text-xs font-bold">{formatCurrency(calculatedResult?.subtotal || 0)}</p>
                        </div>
                        <div className="flex justify-between items-center text-accent-blue">
                            <p className="text-[9px] uppercase font-bold tracking-widest leading-none">Acréscimos (+)</p>
                            <p className="text-xs font-bold leading-none">{formatCurrency(calculatedResult?.extraValue || 0)}</p>
                        </div>
                        <div className="flex justify-between items-center text-red-400">
                            <p className="text-[9px] uppercase font-bold tracking-widest leading-none">Desconto (-)</p>
                            <p className="text-xs font-bold leading-none">{formatCurrency(calculatedResult?.discount || 0)}</p>
                        </div>
                    </div>

                    <div>
                        <p className="text-[10px] text-gray-text font-bold uppercase tracking-widest mb-1">Total do Investimento</p>
                        <p className="text-4xl font-display font-bold text-accent-blue">{formatCurrency(calculatedResult?.grandTotal || 0)}</p>
                    </div>
                </GlassCard>

                <PremiumButton fullWidth onClick={handleSaveBudget} disabled={!calculatedResult?.grandTotal}>
                    SALVAR E GERAR PDF
                </PremiumButton>
            </div>
        </div>
    );
  };

  const ClientsPage = () => {
    const [isAdding, setIsAdding] = useState(false);
    const [newClient, setNewClient] = useState({ name: '', phone: '', address: '' });

    const handleAdd = async () => {
        if (!newClient.name || !user) return;
        const clientId = Math.random().toString(36).substr(2, 9);
        const c: Client = { ...newClient, userId: user.id, id: clientId };
        try {
          await setDoc(doc(db, 'clients', clientId), c);
          setNewClient({ name: '', phone: '', address: '' });
          setIsAdding(false);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `clients/${clientId}`);
        }
    };

    return (
      <div className="min-h-screen px-6 pt-12 pb-32">
          <header className="flex justify-between items-center mb-10">
              <div className="flex items-center gap-4">
                  <motion.button 
                    whileHover={{ scale: 1.1, backgroundColor: "rgba(255,255,255,0.1)" }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setView('dashboard')} 
                    className="w-10 h-10 rounded-xl glass flex items-center justify-center shadow-xl"
                  >
                      <ChevronLeft size={20} />
                  </motion.button>
                  <h2 className="text-3xl font-display font-bold">Clientes</h2>
              </div>
              <motion.button 
                whileHover={{ scale: 1.1, boxShadow: "0 0 20px rgba(30,200,255,0.4)" }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsAdding(!isAdding)} 
                className="w-12 h-12 bg-accent-blue rounded-2xl flex items-center justify-center shadow-lg transition-all"
              >
                  {isAdding ? <X /> : <PlusCircle size={24} />}
              </motion.button>
          </header>

          <AnimatePresence>
              {isAdding && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mb-8 overflow-hidden">
                      <GlassCard className="space-y-4">
                          <InputField label="Nome do Cliente" placeholder="Ex: João da Silva" value={newClient.name} onChange={(e: any) => setNewClient({...newClient, name: capitalizeName(e.target.value)})} />
                          <InputField label="WhatsApp" placeholder="(00) 00000-0000" value={newClient.phone} onChange={(e: any) => setNewClient({...newClient, phone: formatWhatsApp(e.target.value)})} />
                          <PremiumButton fullWidth onClick={handleAdd} variant="primary">ADICIONAR CLIENTE</PremiumButton>
                      </GlassCard>
                  </motion.div>
              )}
          </AnimatePresence>

          <div className="space-y-4">
              {myClients.map(c => (
                  <GlassCard key={c.id} className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center font-bold text-accent-blue">
                              {c.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                              <h5 className="font-bold text-sm leading-none mb-1">{c.name}</h5>
                              <p className="text-[10px] text-gray-text">{c.phone}</p>
                          </div>
                      </div>
                      <motion.button 
                        whileHover={{ scale: 1.1, backgroundColor: "rgba(239,68,68,0.1)" }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => removeClient(c.id)} 
                        className="w-8 h-8 rounded-lg glass flex items-center justify-center text-red-400 shadow-md"
                      >
                          <Trash2 size={14} />
                      </motion.button>
                  </GlassCard>
              ))}
          </div>
      </div>
    );
  };

  const PDFPreview = () => {
    const budget = selectedBudget || myBudgets[0];

    const generatePDF = () => {
        const doc = new jsPDF();

        const getMaterialsFromBudget = (budget: Budget) => {
            if (!budget.details || !budget.details.quantity) return [];
            
            const qty = budget.details.quantity;
            const type = budget.serviceType.toLowerCase();
            
            if (type.includes('forro')) {
              return [
                { name: 'Placas de Gesso (60x60)', qty: Math.ceil(qty / 0.36), unit: 'un' },
                { name: 'Arame Galvanizado nº 18', qty: Math.ceil(qty * 1.8), unit: 'm' },
                { name: 'Gesso Cola (Sacos 5kg)', qty: Math.ceil(qty * 0.15), unit: 'un' },
                { name: 'Gesso em Pó (Revestimento)', qty: Math.ceil(qty * 1.2), unit: 'kg' },
                { name: 'Buchas S6 com Anel', qty: Math.ceil(qty * 4.5), unit: 'un' },
                { name: 'Parafusos 3.5x40mm', qty: Math.ceil(qty * 4.5), unit: 'un' },
                { name: 'Fita de Junção (Telinha)', qty: Math.ceil(qty / 8), unit: 'rl' },
                { name: 'Lixa Massa nº 100/120', qty: Math.ceil(qty / 5), unit: 'un' }
              ];
            }
            
            if (type.includes('drywall') || type.includes('parede')) {
              return [
                { name: 'Chapas Drywall ST 1.20x2.40', qty: Math.ceil(qty / 2.8), unit: 'un' },
                { name: 'Guia 48mm / 70mm (3m)', qty: Math.ceil(qty * 0.8), unit: 'br' },
                { name: 'Montante 48mm / 70mm (3m)', qty: Math.ceil(qty * 1.4), unit: 'br' },
                { name: 'Parafuso Metal 13mm (Kneedle)', qty: Math.ceil(qty * 15), unit: 'un' },
                { name: 'Parafuso Drywall 25mm (TTPC)', qty: Math.ceil(qty * 30), unit: 'un' },
                { name: 'Massa para Drywall (20kg)', qty: Math.ceil(qty / 10), unit: 'un' },
                { name: 'Fita Papel Microperfurada', qty: Math.ceil(qty / 15), unit: 'rl' },
                { name: 'Bucha S6 + Parafuso (Fixação Guia)', qty: Math.ceil(qty * 4), unit: 'un' },
                { name: 'Lã de Vidro/Rocha (Isolamento)', qty: qty, unit: 'm2' }
              ];
            }
        
            if (type.includes('moldura') || type.includes('sanca')) {
              return [
                { name: 'Peças decorativas (60cm/100cm)', qty: Math.ceil(qty / 0.8), unit: 'un' },
                { name: 'Gesso Cola (Sacos 5kg)', qty: Math.ceil(qty * 0.2), unit: 'un' },
                { name: 'Gesso em Pó (Acabamento)', qty: Math.ceil(qty * 0.4), unit: 'kg' },
                { name: 'Lixa Fina nº 150', qty: Math.ceil(qty / 10), unit: 'un' },
                { name: 'Estopa para Limpeza', qty: 1, unit: 'un' }
              ];
            }

            if (type.includes('textura') || type.includes('pintura')) {
                return [
                  { name: 'Massa Corrida / Acrílica', qty: Math.ceil(qty * 1.5), unit: 'kg' },
                  { name: 'Fita Crepe (Rolo)', qty: Math.ceil(qty / 20), unit: 'rl' },
                  { name: 'Lixa para Parede nº 180', qty: Math.ceil(qty / 8), unit: 'un' },
                  { name: 'Selador Acrílico', qty: Math.ceil(qty / 15), unit: 'L' }
                ];
            }
            
            return [
              { name: 'Materiais Base Estimados', qty: 1, unit: 'un' },
              { name: 'Insumos de Instalação Gerais', qty: qty, unit: budget.details.unit || 'un' }
            ];
          };
        
        // Background Header
        doc.setFillColor(10, 10, 15); // Dark background
        doc.rect(0, 0, 210, 50, 'F');
        
        // Brand Color Accent
        doc.setFillColor(30, 200, 255);
        doc.rect(0, 48, 210, 2, 'F');

        doc.setFont("helvetica", "bold");
        doc.setFontSize(24);
        doc.setTextColor(255, 255, 255);
        doc.text("PROPOSTA DE SERVIÇO", 105, 30, { align: 'center' });

        doc.setTextColor(150, 150, 150);
        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.text(`NÚMERO DO ORÇAMENTO: #${budget.id.toUpperCase()}`, 105, 40, { align: 'center' });

        // Meta Info
        doc.setTextColor(50, 50, 50);
        doc.setFontSize(10);
        doc.text(`Data de Emissão: ${budget.date}`, 190, 60, { align: 'right' });

        // User Info (Professional)
        doc.setFillColor(245, 248, 255);
        doc.roundedRect(15, 65, 85, 45, 3, 3, 'F');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(30, 200, 255);
        doc.text("DADOS DO PROFISSIONAL", 20, 75);
        
        doc.setFontSize(9);
        doc.setTextColor(30, 30, 30);
        doc.text(`${user?.companyName || budget.professionalName || 'Empresa Profissional'}`, 20, 83);
        
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(100, 100, 100);
        doc.text(`${budget.professionalJob || user?.profession || 'Profissional'}`, 20, 88);
        
        doc.setTextColor(80, 80, 80);
        doc.text(`Resp: ${budget.professionalName || user?.name}`, 20, 95);
        doc.text(`Whats: ${budget.professionalPhone || user?.whatsapp}`, 20, 101);
        doc.text(`E-mail: ${budget.professionalEmail || user?.email}`, 20, 107);

        // Client Info
        doc.setFillColor(245, 245, 245);
        doc.roundedRect(110, 65, 85, 45, 3, 3, 'F');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text("DADOS DO CLIENTE", 115, 75);
        
        doc.setFontSize(9);
        doc.setTextColor(30, 30, 30);
        doc.text(`${budget.clientName}`, 115, 83);
        
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(80, 80, 80);
        doc.text(`Contato: ${budget.clientPhone || 'Não informado'}`, 115, 90);
        doc.text(`Data Proposta: ${budget.date}`, 115, 96);

        // Details Section
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(10, 10, 15);
        doc.text("DETALHAMENTO TÉCNICO", 15, 125);
        
        // Table Header
        doc.setFillColor(30, 200, 255);
        doc.roundedRect(15, 130, 180, 10, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(9);
        doc.text("DESCRIÇÃO DO SERVIÇO", 20, 136.5);
        doc.text("MEDIDAS", 90, 136.5);
        doc.text("QTDE", 130, 136.5);
        doc.text("TOTAL", 185, 136.5, { align: 'right' });

        // Table Content
        doc.setTextColor(30, 30, 30);
        doc.setFont("helvetica", "normal");
        doc.text(`${budget.serviceType}`, 20, 150);
        
        if (budget.details) {
            const dim = budget.details.width && budget.details.length 
                ? `${budget.details.width}m x ${budget.details.length}m` 
                : '-';
            doc.text(dim, 90, 150);
            doc.text(`${budget.details.quantity?.toFixed(2)} ${budget.details.unit}`, 130, 150);
        } else {
            doc.text("-", 90, 150);
            doc.text("-", 130, 150);
        }
        
        doc.setFont("helvetica", "bold");
        doc.text(`${formatCurrency(budget.subtotal || budget.totalValue)}`, 185, 150, { align: 'right' });

        // Breakdown Section
        doc.setDrawColor(240, 240, 240);
        doc.line(15, 160, 195, 160);
        
        // Material List Section
        const materials = getMaterialsFromBudget(budget);
        let currentY = 170;
        
        if (materials.length > 0) {
            doc.setFont("helvetica", "bold");
            doc.setFontSize(10);
            doc.setTextColor(30, 200, 255);
            doc.text("LISTA BASE DE MATERIAIS (ESTIMATIVA DE OBRA)", 15, currentY);
            
            doc.setFontSize(8);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(80, 80, 80);
            materials.forEach((mat, index) => {
                doc.text(`• ${mat.name}: ${mat.qty} ${mat.unit}`, 20, currentY + 7 + (index * 5));
            });
            currentY += 12 + (materials.length * 5);
        }

        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.setFont("helvetica", "bold");
        doc.text("* RESUMO DE VALORES:", 15, currentY);
        
        doc.setFont("helvetica", "normal");
        doc.text(`- Subtotal do Serviço: ${formatCurrency(budget.subtotal || budget.totalValue)}`, 20, currentY + 8);
        doc.setTextColor(30, 200, 255);
        doc.text(`- Adicionais/Acréscimos: + ${formatCurrency(budget.extraValue || 0)}`, 20, currentY + 14);
        doc.setTextColor(239, 68, 68);
        doc.text(`- Desconto Aplicado: - ${formatCurrency(budget.discount || 0)}`, 20, currentY + 20);

        // Grand Total Box - Calculate if we need a new page
        let boxY = currentY + 30;
        if (boxY > 230) {
            doc.addPage();
            boxY = 20;
        }

        doc.setFillColor(10, 10, 15);
        doc.roundedRect(120, boxY, 75, 30, 5, 5, 'F');
        
        doc.setTextColor(150, 150, 150);
        doc.setFontSize(10);
        doc.text("VALOR TOTAL FINAL", 157.5, boxY + 10, { align: 'center' });
        
        doc.setTextColor(30, 200, 255);
        doc.setFontSize(18);
        doc.setFont("helvetica", "bold");
        doc.text(formatCurrency(budget.totalValue), 157.5, boxY + 22, { align: 'center' });

        // Pix Info (if available)
        if (budget.pixKey) {
            doc.setFillColor(245, 248, 255);
            doc.roundedRect(15, boxY, 100, 30, 3, 3, 'F');
            
            doc.setFontSize(9);
            doc.setTextColor(30, 200, 255);
            doc.text("FORMA DE PAGAMENTO: PIX", 20, boxY + 10);
            
            doc.setFontSize(8);
            doc.setTextColor(50, 50, 50);
            doc.setFont("helvetica", "bold");
            doc.text(`CHAVE: ${budget.pixKey}`, 20, boxY + 18);
            
            if (budget.pixName) {
                doc.setFont("helvetica", "normal");
                doc.text(`TITULAR: ${budget.pixName}`, 20, boxY + 24);
            }
        }

        // Footer / Terms
        const footerY = boxY + 40;
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.setFont("helvetica", "bold");
        doc.text("OBSERVAÇÕES E TERMOS:", 15, footerY);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(150, 150, 150);
        doc.text("1. Este orçamento tem validade de 15 dias corridos.", 15, footerY + 7);
        doc.text("2. O início do serviço está condicionado à aprovação formal e disponibilidade de agenda.", 15, footerY + 12);
        doc.text("3. Eventuais mudanças no projeto original acarretarão em novos custos.", 15, footerY + 17);

        doc.setFillColor(30, 200, 255);
        doc.rect(15, 280, 180, 0.5, 'F');
        doc.text("Documento assinado digitalmente via MestreApp", 105, 287, { align: 'center' });

        return doc;
    };

    const handleDownloadPDF = () => {
        const doc = generatePDF();
        doc.save(`ORCAMENTO_${budget.clientName.replace(/\s+/g, '_')}_${budget.id.substr(0,4)}.pdf`);
    };

    const handleSharePDF = async () => {
        const doc = generatePDF();
        const pdfBlob = doc.output('blob');
        const pdfFile = new File([pdfBlob], `Orcamento_${budget.clientName.replace(/\s+/g, '_')}.pdf`, { type: 'application/pdf' });

        if (navigator.share && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
            try {
                await navigator.share({
                    files: [pdfFile],
                    title: `Orçamento - ${budget.serviceType}`,
                    text: `Olá, segue o orçamento para ${budget.serviceType}.`
                });
            } catch (error) {
                console.error('Erro ao compartilhar:', error);
                handleWhatsAppFallback();
            }
        } else {
            handleWhatsAppFallback();
        }
    };

    const handleWhatsAppFallback = () => {
        const message = `*ORÇAMENTO DIGITAL - ${budget.serviceType.toUpperCase()}*\n\n` +
            `*Profissional:* ${budget.professionalName || user?.name}\n` +
            `*Empresa:* ${user?.companyName}\n` +
            `*Cargo:* ${budget.professionalJob || user?.profession}\n\n` +
            `*Cliente:* ${budget.clientName}\n` +
            `*Data:* ${budget.date}\n\n` +
            `--- Detalhes ---\n` +
            `*Subtotal:* ${formatCurrency(budget.subtotal || budget.totalValue)}\n` +
            (budget.extraValue ? `*Acréscimos:* ${formatCurrency(budget.extraValue)}\n` : '') +
            (budget.discount ? `*Desconto:* ${formatCurrency(budget.discount)}\n` : '') +
            `*TOTAL FINAL: ${formatCurrency(budget.totalValue)}*\n\n` +
            (budget.pixKey ? `--- Pagamento ---\n*CHAVE PIX:* ${budget.pixKey}\n${budget.pixName ? `*Titular:* ${budget.pixName}` : ''}` : '') +
            `\n\n_O arquivo PDF completo foi gerado e está pronto para download no app._`;

        const phone = budget.clientPhone?.replace(/\D/g, '') || '';
        const url = `https://api.whatsapp.com/send?phone=55${phone}&text=${encodeURIComponent(message)}`;
        window.open(url, '_blank');
    };

    return (
        <div className="min-h-screen px-6 pt-12 pb-32">
            <header className="flex items-center gap-4 mb-8">
                <motion.button 
                    whileHover={{ scale: 1.1, backgroundColor: "rgba(255,255,255,0.1)" }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setView('dashboard')} 
                    className="w-10 h-10 rounded-xl glass flex items-center justify-center shadow-xl"
                >
                    <ChevronLeft size={20} />
                </motion.button>
                <h2 className="text-2xl font-display font-bold">Visualização</h2>
            </header>

            <div className="flex flex-col items-center">
                <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="aspect-[1/1.414] w-full max-w-sm bg-white text-black p-8 rounded-3xl shadow-3xl flex flex-col mb-10 overflow-hidden relative"
                >
                    <div className="absolute top-0 left-0 w-full h-2 bg-accent-blue shadow-[0_10px_20px_rgba(30,200,255,0.4)]" />
                    
                    <div className="flex justify-between items-start mb-8 pt-4">
                        <div className="max-w-[70%]">
                           <h4 className="text-lg font-bold font-display leading-tight mb-1 text-gray-900">{budget.serviceType}</h4>
                           <p className="text-[7px] text-accent-blue font-bold uppercase tracking-widest">{budget.date}</p>
                        </div>
                        <div className="w-10 h-10 bg-accent-blue rounded-xl flex items-center justify-center text-white shrink-0">
                            <FileText size={20} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-6 pt-2 border-t border-gray-100">
                        <div className="space-y-1">
                            <p className="text-[6px] text-accent-blue font-bold tracking-widest uppercase">Profissional</p>
                            <p className="font-bold text-[9px] truncate leading-tight">{budget.professionalName || user?.name}</p>
                            <p className="text-[7px] text-gray-500 font-medium">{budget.professionalJob || user?.profession}</p>
                            <p className="text-[7px] text-gray-400 truncate">{budget.professionalEmail || user?.email}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-[6px] text-gray-400 font-bold tracking-widest uppercase">Cliente</p>
                            <p className="font-bold text-[9px] truncate leading-tight font-display">{budget.clientName}</p>
                            <p className="text-[7px] text-gray-500">{budget.clientPhone || '---'}</p>
                        </div>
                    </div>

                    {budget.details && (
                        <div className="bg-gray-50 rounded-2xl p-4 mb-4 space-y-3">
                            <p className="text-[6px] text-gray-400 font-bold tracking-widest uppercase pb-1 border-b border-gray-200">Especificações Técnicas</p>
                            <div className="grid grid-cols-2 gap-y-2">
                                <div>
                                    <p className="text-[5px] text-gray-400 font-bold uppercase">Medidas</p>
                                    <p className="text-[9px] font-bold">{budget.details.width}m x {budget.details.length}m</p>
                                </div>
                                <div>
                                    <p className="text-[5px] text-gray-400 font-bold uppercase">Área/Comp.</p>
                                    <p className="text-[9px] font-bold">{budget.details.quantity?.toFixed(2)} {budget.details.unit}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="bg-gray-100/50 rounded-xl p-3 mb-6 space-y-1.5 grayscale opacity-80">
                        <div className="flex justify-between items-center text-[8px]">
                            <span className="font-bold text-gray-400">SUBTOTAL</span>
                            <span className="font-bold">{formatCurrency(budget.subtotal || budget.totalValue)}</span>
                        </div>
                        <div className="flex justify-between items-center text-[8px] text-accent-blue">
                            <span className="font-bold">ACRÉSCIMOS (+)</span>
                            <span className="font-bold">{formatCurrency(budget.extraValue || 0)}</span>
                        </div>
                        <div className="flex justify-between items-center text-[8px] text-red-500">
                            <span className="font-bold">DESCONTO (-)</span>
                            <span className="font-bold">{formatCurrency(budget.discount || 0)}</span>
                        </div>
                    </div>

                    {budget.pixKey && (
                        <div className="bg-accent-blue/5 border border-accent-blue/10 rounded-xl p-3 mb-6">
                            <div className="flex items-center gap-2 text-accent-blue mb-1">
                                <ShieldCheck size={12} />
                                <span className="text-[7px] font-bold uppercase tracking-widest">Informações de Pagamento (PIX)</span>
                            </div>
                            <p className="text-[10px] font-bold text-gray-800 break-all">Chave: {budget.pixKey}</p>
                            {budget.pixName && <p className="text-[8px] text-gray-500 mt-0.5">Favorecido: {budget.pixName}</p>}
                        </div>
                    )}

                    <div className="mt-auto pt-4 border-t border-gray-100 flex flex-col items-center">
                        <p className="text-[8px] text-gray-500 text-center uppercase tracking-widest mb-1">Valor Total Final</p>
                        <p className="text-3xl font-display font-bold text-center text-accent-blue mb-2">{formatCurrency(budget.totalValue)}</p>
                        <div className="px-4 py-1.5 bg-accent-blue/5 rounded-full border border-accent-blue/10">
                            <p className="text-[7px] font-bold text-accent-blue uppercase tracking-widest">Orçamento Digital MestreApp</p>
                        </div>
                    </div>
                </motion.div>

                <div className="grid grid-cols-2 gap-3">
                    <PremiumButton fullWidth onClick={handleDownloadPDF} className="flex-col py-3 gap-1">
                        <Download size={20} />
                        <span className="text-[9px] uppercase font-bold tracking-widest leading-none">Baixar PDF</span>
                    </PremiumButton>

                    <motion.button
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleSharePDF}
                        className="w-full flex flex-col items-center justify-center gap-1 py-3 bg-green-500 text-white font-bold rounded-2xl transition-all shadow-lg shadow-green-500/20"
                    >
                        <Send size={20} />
                        <span className="text-[9px] uppercase font-bold tracking-widest leading-none">Enviar PDF</span>
                    </motion.button>
                </div>
            </div>
        </div>
    );
  };

  const ProfilePage = () => {
    const [editMode, setEditMode] = useState(false);
    const [form, setForm] = useState({ 
        name: user?.name || '', 
        company: user?.companyName || '', 
        whatsapp: user?.whatsapp || '',
        profession: user?.profession || 'Gesseiro',
        email: user?.email || '',
        password: user?.password || '',
        defaultPixKey: user?.defaultPixKey || '',
        defaultPixName: user?.defaultPixName || ''
    });
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleSave = async () => {
        if (!user) return;
        const updated = { 
            ...user, 
            name: form.name, 
            companyName: form.company, 
            whatsapp: form.whatsapp, 
            profession: form.profession,
            email: form.email,
            password: form.password,
            defaultPixKey: form.defaultPixKey,
            defaultPixName: form.defaultPixName
        };
        try {
          await setDoc(doc(db, 'users', user.id), updated);
          setUser(updated);
          setEditMode(false);
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${user.id}`);
        }
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && user) {
            const reader = new FileReader();
            reader.onloadend = async () => {
                const updated = { ...user, avatarUrl: reader.result as string };
                try {
                  await setDoc(doc(db, 'users', user.id), updated);
                  setUser(updated);
                } catch (error) {
                  handleFirestoreError(error, OperationType.UPDATE, `users/${user.id}`);
                }
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className="min-h-screen px-6 pt-12 pb-32">
            <header className="flex items-center gap-4 mb-10">
                <motion.button 
                    whileHover={{ scale: 1.1, backgroundColor: "rgba(255,255,255,0.1)" }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setView('dashboard')} 
                    className="w-10 h-10 rounded-xl glass flex items-center justify-center shadow-xl"
                >
                    <ChevronLeft size={20} />
                </motion.button>
                <h2 className="text-3xl font-display font-bold">Meu <span className="text-accent-blue">Perfil</span></h2>
            </header>

            <div className="flex flex-col items-center mb-10">
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-28 h-28 rounded-[2.5rem] glass relative flex items-center justify-center border-4 border-accent-blue/20 mb-4 overflow-hidden cursor-pointer group shadow-2xl transition-all hover:border-accent-blue/40"
                >
                    {user?.avatarUrl ? (
                        <img src={user.avatarUrl} alt="Perfil" className="w-full h-full object-cover" />
                    ) : (
                        <>
                            <div className="absolute inset-0 bg-gradient-to-tr from-accent-blue/10 to-purple-main/10" />
                            <UserIcon size={48} className="text-accent-blue relative z-10" />
                        </>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity z-20">
                        <Plus size={24} className="text-white" />
                    </div>
                </div>
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleImageUpload} 
                />
                <h4 className="text-xl font-bold font-display">{user?.name}</h4>
                <p className="text-[10px] text-accent-blue uppercase tracking-widest font-bold opacity-60">{user?.profession}</p>
            </div>

            <div className="space-y-6">
                <GlassCard className="p-6">
                    {editMode ? (
                        <div className="space-y-4">
                            <InputField label="Nome Completo" value={form.name} onChange={(e: any) => setForm({...form, name: e.target.value})} />
                            <InputField label="Nome da Empresa" value={form.company} onChange={(e: any) => setForm({...form, company: e.target.value})} />
                            <InputField label="WhatsApp" value={form.whatsapp} onChange={(e: any) => setForm({...form, whatsapp: e.target.value})} />
                            
                            <div className="pt-2 border-t border-white/5">
                                <h3 className="text-[10px] text-accent-blue uppercase font-bold tracking-widest mb-4">Dados de Pagamento Padrão</h3>
                                <div className="space-y-4">
                                    <InputField 
                                        label="Chave PIX Padrão" 
                                        placeholder="Seu CPF, E-mail ou Celular"
                                        value={form.defaultPixKey} 
                                        onChange={(e: any) => setForm({...form, defaultPixKey: e.target.value})} 
                                    />
                                    <InputField 
                                        label="Nome do Titular Padrão" 
                                        placeholder="Nome que aparece no banco"
                                        value={form.defaultPixName} 
                                        onChange={(e: any) => setForm({...form, defaultPixName: capitalizeName(e.target.value)})} 
                                    />
                                </div>
                            </div>

                            <InputField label="E-mail de Acesso" value={form.email} onChange={(e: any) => setForm({...form, email: e.target.value})} />
                            <InputField label="Nova Senha" type="password" value={form.password} onChange={(e: any) => setForm({...form, password: e.target.value})} />
                            
                            <div className="space-y-1.5 w-full">
                                <label className="text-[10px] text-gray-text uppercase font-bold tracking-widest ml-1">Profissão / Cargo</label>
                                <div className="relative group">
                                    <Briefcase size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-text group-focus-within:text-accent-blue transition-colors" />
                                    <select 
                                        value={form.profession}
                                        onChange={(e) => setForm({...form, profession: e.target.value})}
                                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-accent-blue/50 transition-all text-sm appearance-none text-white overflow-hidden"
                                    >
                                        {PROFESSIONS.map(p => (
                                            <option key={p} value={p} className="bg-primary-dark text-white">{p}</option>
                                        ))}
                                    </select>
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-text">
                                        <ChevronRight size={16} className="rotate-90" />
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex gap-2 pt-2">
                                <PremiumButton fullWidth onClick={handleSave}>SALVAR ALTERAÇÕES</PremiumButton>
                                <PremiumButton variant="outline" onClick={() => setEditMode(false)}>SAIR</PremiumButton>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="flex justify-between items-center pb-3 border-b border-white/5">
                                <div className="space-y-1">
                                    <p className="text-[8px] text-gray-text font-bold uppercase tracking-widest">Nome Completo</p>
                                    <p className="font-bold text-sm tracking-tight">{user?.name}</p>
                                </div>
                                <motion.button 
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => setEditMode(true)}
                                    className="px-4 py-1.5 glass border-accent-blue/20 text-accent-blue text-[10px] font-bold uppercase tracking-widest rounded-lg"
                                >
                                    Editar Info
                                </motion.button>
                            </div>

                            <div className="grid grid-cols-2 gap-4 pb-3 border-b border-white/5">
                                <div className="space-y-1">
                                    <p className="text-[8px] text-gray-text font-bold uppercase tracking-widest">Cargo / Função</p>
                                    <p className="font-bold text-sm">{user?.profession}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[8px] text-gray-text font-bold uppercase tracking-widest">WhatsApp</p>
                                    <p className="font-bold text-sm">{user?.whatsapp}</p>
                                </div>
                            </div>

                            <div className="space-y-1 pb-3 border-b border-white/5">
                                <p className="text-[8px] text-gray-text font-bold uppercase tracking-widest">E-mail de Acesso</p>
                                <p className="font-bold text-sm truncate">{user?.email}</p>
                            </div>

                            <div className="space-y-1">
                                <p className="text-[8px] text-gray-text font-bold uppercase tracking-widest">Empresa / Negócio</p>
                                <p className="font-bold text-sm">{user?.companyName}</p>
                            </div>

                            <div className="pt-2">
                                <div className="flex items-center gap-2 text-green-400 bg-green-500/10 p-3 rounded-2xl border border-green-500/10">
                                    <ShieldCheck size={16} />
                                    <span className="text-[8px] font-bold uppercase tracking-[0.2em]">Sua conta está ativa e protegida</span>
                                </div>
                            </div>
                        </div>
                    )}
                </GlassCard>

                <GlassCard className="p-4 border-red-500/20 bg-red-500/5">
                   <div className="flex items-center justify-between mb-4">
                      <div><p className="font-bold text-red-500">Zona de Perigo</p><p className="text-[10px] text-gray-text">Desconecte-se de todos os aparelhos</p></div>
                   </div>
        <motion.button 
            whileHover={{ scale: 1.05, color: "#1EC8FF" }}
            whileTap={{ scale: 0.95 }}
            onClick={handleLogout} 
            className="w-full py-4 glass border-red-500/20 text-red-500 font-bold rounded-2xl flex items-center justify-center gap-2 shadow-lg"
        >
           <LogOut size={18} /> LOGOUT DO SISTEMA
        </motion.button>
                </GlassCard>
            </div>
        </div>
    );
  };

  const AdminPanel = () => {
    const [isAdding, setIsAdding] = useState(false);
    const [isEditingSettings, setIsEditingSettings] = useState(false);
    const [newUser, setNewUser] = useState({ name: '', email: '', whatsapp: '', pass: '', profession: 'Gesseiro' });
    const [settingsForm, setSettingsForm] = useState({...appSettings});

    const handleSaveSettings = async () => {
        try {
          await setDoc(doc(db, 'settings', 'config'), settingsForm);
          setIsEditingSettings(false);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'settings/config');
        }
    };

    const handleAdd = async () => {
        if (!newUser.name || !newUser.email || !newUser.pass) return;
        const userId = Math.random().toString(36).substr(2, 9);
        const u: User = { 
            ...newUser, 
            id: userId, 
            password: newUser.pass, 
            companyName: newUser.name + ' ' + newUser.profession,
            profession: newUser.profession,
            isAdmin: false, 
            isSubscribed: true, 
            isActive: true 
        };
        try {
          await setDoc(doc(db, 'users', userId), u);
          setNewUser({ name: '', email: '', whatsapp: '', pass: '', profession: 'Gesseiro' });
          setIsAdding(false);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${userId}`);
        }
    };

    const toggleStatus = async (id: string) => {
        const u = registeredUsers.find(user => user.id === id);
        if (!u) return;
        try {
          await setDoc(doc(db, 'users', id), { ...u, isActive: !u.isActive });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${id}`);
        }
    };

    const deleteUser = async (id: string) => {
        if (id === 'admin-root') return;
        try {
          await deleteDoc(doc(db, 'users', id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `users/${id}`);
        }
    };

    return (
        <div className="min-h-screen px-6 pt-12 pb-32">
            <header className="flex justify-between items-center mb-10">
                <div>
                   <h2 className="text-3xl font-display font-bold">Admin <span className="text-purple-main">MestreApp</span></h2>
                   <p className="text-xs text-gray-text">Gestão da plataforma SaaS</p>
                </div>
                <motion.button 
                    whileHover={{ scale: 1.1, backgroundColor: "rgba(239,68,68,0.1)" }}
                    whileTap={{ scale: 0.9 }}
                    onClick={handleLogout} 
                    className="w-12 h-12 glass rounded-2xl flex items-center justify-center text-red-400 border-red-500/20 shadow-lg"
                >
                    <LogOut size={20} />
                </motion.button>
            </header>

            <div className="grid grid-cols-2 gap-4 mb-10">
                <GlassCard className="p-4 bg-purple-main/10 border-none">
                    <p className="text-[8px] text-gray-text font-bold uppercase mb-1">Profissionais</p>
                    <p className="text-3xl font-display font-bold">{registeredUsers.length}</p>
                </GlassCard>
                <PremiumButton fullWidth variant="purple" onClick={() => setIsAdding(!isAdding)} className="rounded-3xl h-full flex-col font-bold uppercase tracking-widest text-xs gap-2">
                    <UserPlus /> ADD CLIENTE
                </PremiumButton>
            </div>

            <div className="mb-10">
                <motion.button 
                    onClick={() => setIsEditingSettings(!isEditingSettings)}
                    className="w-full py-4 glass border-white/10 rounded-2xl flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-accent-blue"
                >
                    <Settings size={16} /> CONFIGURAÇÕES DE CADASTRO (PIX)
                </motion.button>

                <AnimatePresence>
                    {isEditingSettings && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-4 overflow-hidden">
                            <GlassCard className="space-y-4 border-accent-blue/20">
                                <InputField 
                                    label="Chave PIX de Cadastro (Copia e Cola)" 
                                    placeholder="Cole aqui o código PIX completo..." 
                                    value={settingsForm.registrationPixKey} 
                                    onChange={(e: any) => setSettingsForm({...settingsForm, registrationPixKey: e.target.value})} 
                                />
                                <InputField 
                                    label="Nome do Recebedor" 
                                    placeholder="Ex: MestreApp Oficial" 
                                    value={settingsForm.registrationPixName} 
                                    onChange={(e: any) => setSettingsForm({...settingsForm, registrationPixName: e.target.value})} 
                                />
                                <InputField 
                                    label="Valor da Assinatura (R$)" 
                                    type="number"
                                    placeholder="11.49" 
                                    value={settingsForm.registrationPrice} 
                                    onChange={(e: any) => setSettingsForm({...settingsForm, registrationPrice: parseFloat(e.target.value)})} 
                                />
                                <PremiumButton fullWidth onClick={handleSaveSettings}>SALVAR CONFIGURAÇÕES</PremiumButton>
                            </GlassCard>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <AnimatePresence>
                {isAdding && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mb-10 overflow-hidden">
                        <GlassCard className="space-y-4 border-purple-main/20">
                            <InputField label="Nome Completo" value={newUser.name} onChange={(e:any) => setNewUser({...newUser, name: capitalizeName(e.target.value)})} />
                            <InputField label="E-mail de Acesso" value={newUser.email} onChange={(e:any) => setNewUser({...newUser, email: e.target.value})} />
                            <InputField label="WhatsApp" value={newUser.whatsapp} onChange={(e:any) => setNewUser({...newUser, whatsapp: formatWhatsApp(e.target.value)})} />
                            <div className="space-y-1.5 w-full">
                                <label className="text-[10px] text-gray-text uppercase font-bold tracking-widest ml-1">Profissão / Cargo</label>
                                <div className="relative group">
                                    <Briefcase size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-text group-focus-within:text-accent-blue transition-colors" />
                                    <select 
                                        value={newUser.profession}
                                        onChange={(e) => setNewUser({...newUser, profession: e.target.value})}
                                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-accent-blue/50 transition-all text-sm appearance-none text-white overflow-hidden"
                                    >
                                        {PROFESSIONS.map(p => (
                                            <option key={p} value={p} className="bg-primary-dark text-white">{p}</option>
                                        ))}
                                    </select>
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-text">
                                        <ChevronRight size={16} className="rotate-90" />
                                    </div>
                                </div>
                            </div>
                            <InputField label="Senha Padrão" isPassword value={newUser.pass} onChange={(e:any) => setNewUser({...newUser, pass: e.target.value})} />
                            <PremiumButton fullWidth variant="purple" onClick={handleAdd}>CRIAR ACESSO VITALÍCIO</PremiumButton>
                        </GlassCard>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="space-y-4">
                {registeredUsers.map(u => (
                    <GlassCard key={u.id} className={cn("p-4 border-none", u.isActive ? "bg-white/5" : "bg-red-500/10 opacity-60")}>
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-purple-main/20 flex items-center justify-center text-purple-main font-bold capitalize">
                                    {u.name.charAt(0)}
                                </div>
                                <div>
                                    <h5 className="font-bold text-sm leading-none mb-1">{u.name}</h5>
                                    <p className="text-[10px] text-gray-text">{u.email}</p>
                                </div>
                            </div>
                            <motion.button 
                                whileHover={{ scale: 1.1, backgroundColor: "rgba(255,255,255,0.1)" }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => toggleStatus(u.id)} 
                                className={cn("px-2 py-1 rounded text-[8px] font-bold uppercase tracking-widest shadow-sm", u.isActive ? "bg-green-400/10 text-green-400" : "bg-red-400/10 text-red-100")}
                            >
                                {u.isActive ? 'Ativo' : 'Inativo'}
                            </motion.button>
                        </div>
                        <div className="flex gap-2">
                             <PremiumButton fullWidth variant="outline" className="py-2 text-[10px]" onClick={() => {
                                 const p = prompt('Nova Senha:', u.password);
                                 if (p) {
                                     setRegisteredUsers(prev => prev.map(usr => usr.id === u.id ? {...usr, password: p} : usr));
                                 }
                             }}>SENHA</PremiumButton>
                             <motion.button 
                                whileHover={{ scale: 1.1, backgroundColor: "rgba(239,68,68,0.1)" }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => deleteUser(u.id)} 
                                className="w-10 h-10 glass rounded-2xl flex items-center justify-center text-red-400 shadow-md"
                            >
                                <Trash2 size={16} />
                            </motion.button>
                        </div>
                    </GlassCard>
                ))}
            </div>
        </div>
    );
  };

  const AllBudgets = () => {
    const [search, setSearch] = useState('');
    const filtered = myBudgets.filter(b => b.clientName.toLowerCase().includes(search.toLowerCase()) || b.serviceType.toLowerCase().includes(search.toLowerCase()));

    return (
        <div className="min-h-screen px-6 pt-12 pb-32">
             <header className="flex items-center gap-4 mb-8">
                <motion.button 
                    whileHover={{ scale: 1.1, backgroundColor: "rgba(255,255,255,0.1)" }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setView('dashboard')} 
                    className="w-10 h-10 rounded-xl glass flex items-center justify-center shadow-xl"
                >
                    <ChevronLeft size={20} />
                </motion.button>
                <h2 className="text-3xl font-display font-bold">Relatórios</h2>
            </header>

            <InputField icon={Search} placeholder="Buscar por cliente ou serviço..." value={search} onChange={(e: any) => setSearch(e.target.value)} />

            <div className="space-y-4 mt-8">
                {filtered.map(b => (
                    <GlassCard key={b.id} className="p-4 border-none bg-white/5">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h4 className="font-bold text-sm uppercase tracking-tight">{b.clientName}</h4>
                                <p className="text-[10px] text-accent-blue font-bold uppercase tracking-widest">{b.serviceType}</p>
                            </div>
                            <div className="text-right">
                                <p className="font-display font-bold">{formatCurrency(b.totalValue)}</p>
                                <button 
                                    onClick={() => toggleBudgetStatus(b.id)}
                                    className={cn(
                                        "text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full inline-block mt-1 transition-all active:scale-95",
                                        b.status === 'Pago' ? "bg-green-400/10 text-green-400" : "bg-yellow-400/10 text-yellow-400"
                                    )}
                                >
                                    {b.status}
                                </button>
                                <p className="text-[8px] text-gray-text font-bold uppercase tracking-widest mt-1">{b.date}</p>
                            </div>
                        </div>
                        <div className="flex gap-2 mt-4 pt-4 border-t border-white/5">
                             <motion.button 
                                whileHover={{ scale: 1.05, backgroundColor: "rgba(255,255,255,0.1)" }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => { setSelectedBudget(b); setView('pdf_preview'); }} 
                                className="flex-1 py-2 glass rounded-xl text-[10px] font-bold uppercase tracking-widest text-accent-blue flex items-center justify-center gap-2 shadow-md"
                            >
                                VER PDF
                            </motion.button>
                             <motion.button 
                                whileHover={{ scale: 1.1, backgroundColor: "rgba(239,68,68,0.1)" }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => removeBudget(b.id)} 
                                className="w-10 h-10 glass rounded-xl flex items-center justify-center text-red-500 shadow-md"
                            >
                                <Trash2 size={14} />
                            </motion.button>
                        </div>
                    </GlassCard>
                ))}
            </div>
        </div>
    );
  };

  const DemoScreen = () => (
    <div className="min-h-screen bg-primary-dark select-none pb-32">
      <div className="sticky top-0 z-50 glass px-6 py-4 flex items-center justify-between border-b border-white/5">
        <motion.button 
           whileHover={{ x: -5, color: "#fff" }}
           whileTap={{ scale: 0.95 }}
           onClick={() => setView('landing')} 
           className="flex items-center gap-2 text-accent-blue font-bold text-xs"
        >
          <ChevronLeft size={16} /> VOLTAR
        </motion.button>
        <span className="text-[10px] font-bold text-gray-text uppercase tracking-widest">Visualização Pro</span>
      </div>

      <div className="space-y-24 py-12 px-6 overflow-hidden">
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center"
          >
              <h3 className="text-4xl font-display font-bold mb-4 leading-tight">Potencialize seu <br/><span className="text-accent-blue">Negócio</span></h3>
              <p className="text-gray-text text-sm max-w-[240px] mx-auto leading-relaxed">Visualize como o MestreApp transforma sua rotina profissional.</p>
          </motion.section>

          {/* Screen 1: Dashboard */}
          <motion.section 
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
              <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-accent-blue/10 rounded-lg flex items-center justify-center text-accent-blue"><LayoutDashboard size={16} /></div>
                  <h4 className="font-bold uppercase tracking-widest text-[10px] text-gray-text">Controle Financeiro</h4>
              </div>
              <div className="glass rounded-[2.5rem] border border-white/10 overflow-hidden shadow-2xl scale-95 origin-top transition-all duration-700 relative group">
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent to-primary-dark/80 z-10" />
                  <div className="p-6 bg-accent-blue/5 relative">
                      <div className="flex justify-between items-center mb-8">
                          <div className="w-10 h-10 rounded-xl bg-white/10" />
                          <div className="flex gap-2">
                             <div className="w-8 h-8 rounded-lg bg-white/5" />
                             <div className="w-8 h-8 rounded-lg bg-white/5" />
                          </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 mb-8">
                          <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                             <div className="w-8 h-1 bg-accent-blue/40 rounded-full mb-3" />
                             <div className="w-12 h-6 bg-white/10 rounded-lg" />
                          </div>
                          <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                             <div className="w-8 h-1 bg-purple-main/40 rounded-full mb-3" />
                             <div className="w-12 h-6 bg-white/10 rounded-lg" />
                          </div>
                      </div>
                      <div className="h-32 bg-white/5 rounded-2xl border border-white/5 p-4">
                         <div className="flex items-center justify-between mb-4">
                            <div className="w-16 h-2 bg-white/10 rounded-full" />
                            <div className="flex gap-1">
                               {[1,2,3].map(i => <div key={i} className="w-1.5 h-1.5 rounded-full bg-white/20" />)}
                            </div>
                         </div>
                         <div className="flex items-end gap-1 h-12">
                            {[40, 70, 45, 90, 65, 80, 50].map((h, i) => (
                               <div key={i} className="flex-1 bg-accent-blue/20 rounded-t-sm" style={{ height: `${h}%` }} />
                            ))}
                         </div>
                      </div>
                  </div>
              </div>
          </motion.section>

          {/* Screen 2: Calculators */}
          <motion.section 
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
              <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-purple-main/10 rounded-lg flex items-center justify-center text-purple-main"><Calculator size={16} /></div>
                  <h4 className="font-bold uppercase tracking-widest text-[10px] text-gray-text">Cálculos Inteligentes</h4>
              </div>
              <div className="space-y-3">
                  {[
                    { n: 'Drywall / Paredes', i: <LayoutDashboard size={18}/> },
                    { n: 'Forro de Gesso', i: <Home size={18}/> },
                    { n: 'Sanca Iluminada', i: <TrendingUp size={18}/> }
                  ].map((c, idx) => (
                      <div key={idx} className="p-4 glass rounded-2xl flex items-center gap-4 border border-white/10 shadow-lg scale-95 opacity-90">
                          <div className="w-12 h-12 bg-accent-blue/10 rounded-xl flex items-center justify-center text-accent-blue">{c.i}</div>
                          <div className="flex-grow">
                             <span className="font-bold text-xs uppercase tracking-wider block mb-1">{c.n}</span>
                             <div className="w-20 h-1 bg-white/5 rounded-full" />
                          </div>
                          <ChevronRight size={14} className="text-gray-text" />
                      </div>
                  ))}
              </div>
          </motion.section>

          {/* Screen 3: PDF */}
          <motion.section 
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
              <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-green-400/10 rounded-lg flex items-center justify-center text-green-400"><Download size={16} /></div>
                  <h4 className="font-bold uppercase tracking-widest text-[10px] text-gray-text">Orçamentos em PDF</h4>
              </div>
              <div className="aspect-[1/1.414] w-full max-w-[240px] mx-auto bg-white rounded-2xl shadow-[0_30px_60px_-12px_rgba(0,0,0,0.5)] flex flex-col p-6 opacity-95 relative">
                  <div className="absolute top-0 left-0 w-full h-1.5 bg-accent-blue" />
                  <div className="w-full h-1 bg-accent-blue/10 mb-6 rounded-full" />
                  <div className="space-y-4 mb-8">
                      <div className="space-y-2">
                        <div className="h-3 bg-gray-100 rounded w-full" />
                        <div className="h-3 bg-gray-100 rounded w-3/4" />
                      </div>
                      <div className="space-y-1">
                          {[1,2,3,4].map(i => <div key={i} className="h-1.5 bg-gray-50 rounded w-full" />)}
                      </div>
                  </div>
                  <div className="mt-auto text-center border-t border-gray-100 pt-6">
                      <div className="h-8 bg-accent-blue/10 rounded-xl w-3/4 mx-auto flex items-center justify-center text-[8px] font-bold text-accent-blue uppercase tracking-widest">R$ 2.450,00</div>
                  </div>
              </div>
          </motion.section>

          <motion.section 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            className="text-center pt-8 pb-12"
          >
              <div className="w-16 h-1 bg-accent-blue/30 mx-auto mb-8 rounded-full" />
              <p className="text-2xl font-display font-bold mb-6">Pronto para começar?</p>
              <PremiumButton fullWidth onClick={() => { setView('auth'); setAuthMode('register'); }}>ASSINAR AGORA POR {formatCurrency(appSettings.registrationPrice)}</PremiumButton>
          </motion.section>
      </div>
    </div>
  );

  const AgendaPage = () => {
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');
    const [reason, setReason] = useState('');

    const handleAdd = async () => {
      if (!date || !time || !reason || !user) return;
      const apptId = Math.random().toString(36).substr(2, 9);
      const newAppt: Appointment = {
        id: apptId,
        userId: user.id,
        date,
        time,
        reason,
        status: 'Pendente'
      };
      try {
        await setDoc(doc(db, 'appointments', apptId), newAppt);
        setDate('');
        setTime('');
        setReason('');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `appointments/${apptId}`);
      }
    };

    const handleStatus = async (id: string, newStatus: 'Concluído' | 'Pendente') => {
        const appt = appointments.find(a => a.id === id);
        if (!appt) return;
        try {
          await setDoc(doc(db, 'appointments', id), { ...appt, status: newStatus });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `appointments/${id}`);
        }
    };

    const handleDelete = async (id: string) => {
      try {
        await deleteDoc(doc(db, 'appointments', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `appointments/${id}`);
      }
    };

    return (
      <div className="min-h-screen pb-32 px-6 pt-12">
        <header className="mb-8">
            <h2 className="text-3xl font-display font-bold">Minha <span className="text-purple-main">Agenda</span></h2>
            <p className="text-xs text-gray-text">Organize suas visitas e obras</p>
        </header>

        <GlassCard className="mb-8 border-purple-main/10 text-left">
            <h3 className="text-sm font-bold uppercase tracking-widest mb-4 opacity-50">Agendar Compromisso</h3>
            <div className="space-y-4">
                <InputField label="Data" icon={Calendar} type="date" value={date} onChange={(e: any) => setDate(e.target.value)} />
                <InputField label="Horário" icon={Clock} type="time" value={time} onChange={(e: any) => setTime(e.target.value)} />
                <InputField label="Motivo / Cliente" icon={MessageCircle} placeholder="Ex: Medição obra do João" value={reason} onChange={(e: any) => setReason(e.target.value)} />
                <PremiumButton fullWidth variant="purple" onClick={handleAdd}>AGENDAR AGORA</PremiumButton>
            </div>
        </GlassCard>

        <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest opacity-50 mb-2">Próximos Compromissos</h3>
            {appointments.length === 0 ? (
                <div className="text-center py-12 opacity-30">
                    <Calendar size={48} className="mx-auto mb-4" />
                    <p>Nenhum agendamento encontrado</p>
                </div>
            ) : (
                appointments.map(appt => (
                    <motion.div key={appt.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass p-5 rounded-3xl border border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <button 
                                onClick={() => handleStatus(appt.id, appt.status === 'Concluído' ? 'Pendente' : 'Concluído')}
                                className={cn(
                                    "w-12 h-12 rounded-2xl flex items-center justify-center transition-colors",
                                    appt.status === 'Concluído' ? "bg-green-500/10 text-green-500" : "bg-purple-main/10 text-purple-main"
                                )}
                            >
                                {appt.status === 'Concluído' ? <Check size={20} /> : <Clock size={20} />}
                            </button>
                            <div className="text-left">
                                <h4 className={cn("font-bold text-sm", appt.status === 'Concluído' ? "text-white/40 line-through" : "text-white")}>
                                    {appt.reason}
                                </h4>
                                <p className="text-[10px] text-gray-text uppercase font-bold tracking-widest">{appt.date.split('-').reverse().join('/')} às {appt.time}</p>
                            </div>
                        </div>
                        <button onClick={() => handleDelete(appt.id)} className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center flex-shrink-0">
                            <Trash2 size={18} />
                        </button>
                    </motion.div>
                ))
            )}
        </div>
      </div>
    );
  };

  const ShoppingPage = () => {
    const [productName, setProductName] = useState('');
    const [price, setPrice] = useState('');
    const [deadline, setDeadline] = useState('');

    const handleAdd = async () => {
      if (!productName || !price || !user) return;
      const itemId = Math.random().toString(36).substr(2, 9);
      const newItem: ShoppingItem = {
        id: itemId,
        userId: user.id,
        productName,
        price: parseFloat(price),
        deadline,
        status: 'Pendente'
      };
      try {
        await setDoc(doc(db, 'shopping', itemId), newItem);
        setProductName('');
        setPrice('');
        setDeadline('');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `shopping/${itemId}`);
      }
    };

    const handleStatus = async (id: string, newStatus: 'Comprado' | 'Cancelado') => {
      const item = shoppingItems.find(i => i.id === id);
      if (!item) return;
      try {
        await setDoc(doc(db, 'shopping', id), { ...item, status: newStatus });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `shopping/${id}`);
      }
    };

    const handleDelete = async (id: string) => {
      try {
        await deleteDoc(doc(db, 'shopping', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `shopping/${id}`);
      }
    };

    return (
      <div className="min-h-screen pb-32 px-6 pt-12">
        <header className="mb-8">
            <h2 className="text-3xl font-display font-bold">Minhas <span className="text-accent-blue">Compras</span></h2>
            <p className="text-xs text-gray-text">Controle de materiais e prazos</p>
        </header>

        <GlassCard className="mb-8 border-accent-blue/10 text-left">
            <h3 className="text-sm font-bold uppercase tracking-widest mb-4 opacity-50">Adicionar à Lista</h3>
            <div className="space-y-4">
                <InputField label="Produto / Material" icon={Package} placeholder="Ex: Placas de gesso" value={productName} onChange={(e: any) => setProductName(e.target.value)} />
                <InputField label="Preço Estimado" icon={DollarSign} type="number" placeholder="0.00" value={price} onChange={(e: any) => setPrice(e.target.value)} />
                <InputField label="Prazo de Entrega / Uso" icon={Calendar} type="date" value={deadline} onChange={(e: any) => setDeadline(e.target.value)} />
                <PremiumButton fullWidth onClick={handleAdd}>SALVAR NA LISTA</PremiumButton>
            </div>
        </GlassCard>

        <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest opacity-50 mb-2">Lista de Compras</h3>
            {shoppingItems.length === 0 ? (
                <div className="text-center py-12 opacity-30">
                    <ShoppingBag size={48} className="mx-auto mb-4" />
                    <p>Sua lista está vazia</p>
                </div>
            ) : (
                shoppingItems.map(item => (
                    <motion.div key={item.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass p-5 rounded-3xl border border-white/5">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-4">
                                <div className={cn(
                                    "w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0",
                                    item.status === 'Comprado' ? "bg-green-500/10 text-green-500" : 
                                    item.status === 'Cancelado' ? "bg-red-500/10 text-red-500" : "bg-accent-blue/10 text-accent-blue"
                                )}>
                                    <Package size={20} />
                                </div>
                                <div className="text-left">
                                    <h4 className={cn("font-bold text-sm text-white", item.status === 'Cancelado' && "line-through opacity-50")}>{item.productName}</h4>
                                    <p className="text-[10px] text-gray-text uppercase font-bold tracking-widest">{formatCurrency(item.price)} • Prazo: {item.deadline ? item.deadline.split('-').reverse().join('/') : 'N/A'}</p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => handleDelete(item.id)} className="w-8 h-8 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center flex-shrink-0">
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                        
                        {item.status === 'Pendente' && (
                            <div className="flex gap-2">
                                <button onClick={() => handleStatus(item.id, 'Comprado')} className="flex-grow py-2.5 rounded-xl bg-green-500 text-primary-dark font-bold text-[10px] uppercase tracking-widest flex items-center justify-center gap-1">
                                    <Check size={14} /> MARCAR COMPRADO
                                </button>
                                <button onClick={() => handleStatus(item.id, 'Cancelado')} className="px-4 py-2.5 rounded-xl bg-white/5 text-white/50 font-bold text-[10px] uppercase tracking-widest border border-white/10">
                                    CANCELAR
                                </button>
                            </div>
                        )}

                        {item.status !== 'Pendente' && (
                            <div className={cn(
                                "w-full py-2.5 rounded-xl font-bold text-[10px] uppercase tracking-widest text-center",
                                item.status === 'Comprado' ? "bg-green-500/10 text-green-500 border border-green-500/20" : "bg-red-500/10 text-red-500 border border-red-500/20"
                            )}>
                                {item.status}
                            </div>
                        )}
                    </motion.div>
                ))
            )}
        </div>
      </div>
    );
  };

  // --- RENDERIZADOR DE TELAS ---

  const renderView = () => {
    switch (view) {
      case 'splash': return <SplashScreen />;
      case 'landing': return <LandingPage />;
      case 'auth': return <AuthPage />;
      case 'payment': return <PaymentPage />;
      case 'dashboard': return <MainDashboard />;
      case 'calculators': return <CalculatorSelection />;
      case 'calc_detail': return <CalculatorDetail />;
      case 'clients': return <ClientsPage />;
      case 'pdf_preview': return <PDFPreview />;
      case 'profile': return <ProfilePage />;
      case 'admin': return <AdminPanel />;
      case 'all_budgets': return <AllBudgets />;
      case 'agenda': return <AgendaPage />;
      case 'shopping': return <ShoppingPage />;
      case 'demo': return <DemoScreen />;
      default: return <LandingPage />;
    }
  };

  return (
    <div className="min-h-screen bg-primary-dark text-white font-sans selection:bg-accent-blue selection:text-primary-dark overflow-x-hidden">
        <AnimatePresence mode="wait">
            <motion.div
                key={view}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="max-w-md mx-auto relative min-h-screen"
            >
                {renderView()}

                {/* Bottom Navigation */}
                {['dashboard', 'calculators', 'clients', 'all_budgets', 'agenda', 'shopping'].includes(view) && (
                    <div className="fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-t from-primary-dark via-primary-dark to-transparent pt-12 pb-6 px-6">
                        <div className="max-w-md mx-auto">
                            <div className="glass rounded-[2rem] p-1 flex justify-between items-center border border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
                                <NavButton active={view === 'dashboard'} icon={<Home size={18} />} label="Painel" onClick={() => setView('dashboard')} />
                                <NavButton active={view === 'calculators' || view === 'calc_detail'} icon={<Calculator size={18} />} label="Calcular" onClick={() => setView('calculators')} />
                                <NavButton active={view === 'agenda'} icon={<Calendar size={18} />} label="Agenda" onClick={() => setView('agenda')} />
                                <NavButton active={view === 'shopping'} icon={<ShoppingBag size={18} />} label="Compras" onClick={() => setView('shopping')} />
                                <NavButton active={view === 'clients'} icon={<Users size={18} />} label="Clientes" onClick={() => setView('clients')} />
                                <NavButton active={view === 'all_budgets'} icon={<BarChart3 size={18} />} label="Relatórios" onClick={() => setView('all_budgets')} />
                            </div>
                        </div>
                    </div>
                )}
            </motion.div>
        </AnimatePresence>
    </div>
  );
}

// --- SUB-COMPONENTES AUXILIARES ---

const NavButton = ({ active, icon, label, onClick }: any) => (
    <button 
        onClick={onClick}
        className={cn(
            "flex flex-col items-center gap-1 flex-1 py-3 transition-all relative",
            active ? "text-accent-blue" : "text-gray-text opacity-50 hover:opacity-100"
        )}
    >
        {active && <motion.div layoutId="nav-glow" className="absolute top-0 w-8 h-1 bg-accent-blue rounded-full shadow-[0_0_10px_rgba(30,200,255,0.8)]" />}
        {icon}
        <span className="text-[8px] font-bold uppercase tracking-widest">{label}</span>
    </button>
);

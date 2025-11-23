import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  signInWithCustomToken,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  query,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  Timestamp,
  setDoc,
} from 'firebase/firestore';
import {
  Calendar,
  Users,
  Phone,
  Camera,
  CheckCircle,
  LogOut,
  MessageSquare,
  Plus,
  BarChart2,
  Save,
  X,
  Key,
  Wallet,
  Download,
  Edit,
  Layers,
  Settings,
  Trash2,
  Lock,
  Copy,
  FileText,
  User,
  Shield,
  LogIn,
  Clock,
  CreditCard,
  Coins,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

// --- Fonts Injection (Prompt Full Weights) ---
const fontStyle = document.createElement('style');
fontStyle.innerHTML = `
  @import url('https://fonts.googleapis.com/css2?family=Prompt:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap');
  body { font-family: 'Prompt', sans-serif; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
`;
document.head.appendChild(fontStyle);

// --- Configuration ---
const firebaseConfig = {
  apiKey: 'AIzaSyCnKJu3yU98-sqiyMayMiwDAKaUUxh-VQg',
  authDomain: 'chanpha-resort.firebaseapp.com',
  projectId: 'chanpha-resort',
  storageBucket: 'chanpha-resort.firebasestorage.app',
  messagingSenderId: '832616208030',
  appId: '1:832616208030:web:17e70d393aa4977717cd8f',
  measurementId: 'G-XZMVYGY9FZ',
};

// --- Constants ---
const DEFAULT_ROOM_SEEDS = [
  { id: '1', name: 'บ้าน 1', type: 'บ้านเตียงเดี่ยว', price: 500 },
  { id: '2', name: 'บ้าน 2', type: 'บ้านเตียงเดี่ยว', price: 500 },
  { id: '3', name: 'บ้าน 3', type: 'บ้านใหญ่', price: 700 },
  { id: '4', name: 'ห้อง 4', type: 'ห้องเตียงเดี่ยว', price: 400 },
  { id: '5', name: 'ห้อง 5', type: 'ห้องเตียงเดี่ยว', price: 400 },
  { id: '6', name: 'ห้อง 6', type: 'ห้องเตียงเดี่ยว', price: 400 },
  { id: '10', name: 'ห้อง 10', type: 'ห้องเตียงคู่', price: 500 },
  { id: '11', name: 'ห้อง 11', type: 'ห้องเตียงคู่', price: 500 },
  { id: 'B1', name: 'ห้อง B1', type: 'ห้องเตียงเดี่ยว', price: 350 },
  { id: 'B2', name: 'ห้อง B2', type: 'ห้องเตียงเดี่ยว', price: 350 },
  { id: 'B3', name: 'ห้อง B3', type: 'ห้องเตียงคู่', price: 500 },
];

const DEFAULT_EXPENSE_CATEGORIES = [
  'ค่าแรงคนงาน',
  'ค่าอินเตอร์เน็ต',
  'ของใช้สิ้นเปลือง (สบู่/ทิชชู่)',
  'น้ำดื่ม',
  'ค่าน้ำ/ค่าไฟ',
  'ซ่อมบำรุง',
  'อื่นๆ',
];
const PAYMENT_METHODS = ['เงินสด', 'เงินโอน'];
const COLORS = [
  '#0088FE',
  '#00C49F',
  '#FFBB28',
  '#FF8042',
  '#8884d8',
  '#82ca9d',
  '#ffc658',
  '#ff7300',
  '#413ea0',
  '#e91e63',
];

// --- Utils ---
const formatDate = (date) => date.toISOString().split('T')[0];

const generateSequentialDocNo = (prefix, dateStr, existingDocs) => {
  const yearMonth = dateStr.slice(0, 7).replace('-', '');
  const pattern = new RegExp(`^${prefix}-${yearMonth}-(\\d{3})$`);
  let maxNum = 0;
  existingDocs.forEach((d) => {
    [d.docNo, d.checkInDocNo].forEach((code) => {
      if (code) {
        const match = code.match(pattern);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum) maxNum = num;
        }
      }
    });
  });
  const nextNum = String(maxNum + 1).padStart(3, '0');
  return `${prefix}-${yearMonth}-${nextNum}`;
};

const calculateNights = (start, end) => {
  const diff = new Date(end) - new Date(start);
  const days = diff / (1000 * 60 * 60 * 24);
  return days > 0 ? days : 1;
};

const addDays = (dateStr, days) => {
  const date = new Date(dateStr);
  date.setDate(date.getDate() + parseInt(days));
  return formatDate(date);
};

const exportToCSV = (data, filename) => {
  if (!data || !data.length) return;
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map((row) =>
      headers.map((fieldName) => `"${row[fieldName] || ''}"`).join(',')
    ),
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// --- Components ---
const Modal = ({ title, isOpen, onClose, children, maxWidth = 'max-w-lg' }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div
        className={`bg-white rounded-xl shadow-2xl w-full ${maxWidth} relative flex flex-col max-h-[95vh]`}
      >
        <div className="p-4 border-b flex justify-between items-center sticky top-0 bg-white rounded-t-xl z-10">
          <h2 className="text-xl font-bold text-gray-800">{title}</h2>
          <button
            onClick={onClose}
            className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 text-gray-600"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-4 overflow-y-auto bg-gray-50">{children}</div>
      </div>
    </div>
  );
};

// --- New UI Login Screen ---
const LoginScreen = ({ onLogin }) => {
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [showOwnerInput, setShowOwnerInput] = useState(false);

  const handleOwnerLogin = (e) => {
    e.preventDefault();
    if (pass === '258989') onLogin('owner');
    else setError('รหัสผ่านไม่ถูกต้อง');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-slate-100 flex items-center justify-center p-4 font-sans">
      <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md text-center space-y-8 border border-white/50 backdrop-blur-sm">
        {/* Header */}
        <div>
          <div className="w-24 h-24 bg-gradient-to-tr from-emerald-100 to-teal-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner border-4 border-white">
            <Shield size={48} className="text-emerald-600 drop-shadow-sm" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-800 tracking-tight">
            จันผารีสอร์ท
          </h1>
          <p className="text-gray-500 mt-2 text-sm font-medium">
            ระบบจัดการห้องพัก
          </p>
        </div>

        {/* Login Options */}
        <div className="space-y-4">
          {/* Staff Section */}
          {!showOwnerInput && (
            <div className="group relative">
              <button
                onClick={() => onLogin('staff')}
                className="w-full py-4 bg-white border-2 border-blue-100 hover:border-blue-500 text-gray-700 rounded-2xl transition-all duration-200 flex items-center justify-between px-6 shadow-sm hover:shadow-md group-hover:-translate-y-1"
              >
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <User size={24} />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-lg group-hover:text-blue-700">
                      ทีมงาน
                    </p>
                    <p className="text-xs text-gray-400">
                      เข้าใช้งานทั่วไป (ไม่ต้องใช้รหัส)
                    </p>
                  </div>
                </div>
                <div className="text-gray-300 group-hover:text-blue-500">
                  <ArrowRight size={24} />
                </div>
              </button>
            </div>
          )}

          {/* Owner Section */}
          <div className={`transition-all duration-300 ease-in-out`}>
            {!showOwnerInput ? (
              <button
                onClick={() => setShowOwnerInput(true)}
                className="w-full py-4 bg-white border-2 border-emerald-100 hover:border-emerald-500 text-gray-700 rounded-2xl transition-all duration-200 flex items-center justify-between px-6 shadow-sm hover:shadow-md group hover:-translate-y-1"
              >
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <Lock size={24} />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-lg group-hover:text-emerald-700">
                      เจ้าของกิจการ
                    </p>
                    <p className="text-xs text-gray-400">
                      เข้าถึงรายงานและตั้งค่า
                    </p>
                  </div>
                </div>
                <div className="text-gray-300 group-hover:text-emerald-500">
                  <ArrowRight size={24} />
                </div>
              </button>
            ) : (
              <div className="bg-emerald-50/50 p-6 rounded-2xl border border-emerald-100 animate-fade-in">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-emerald-800 flex items-center gap-2 text-sm">
                    <Lock size={16} /> รหัสผ่านเจ้าของ
                  </h3>
                  <button
                    onClick={() => {
                      setShowOwnerInput(false);
                      setError('');
                      setPass('');
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X size={20} />
                  </button>
                </div>
                <form onSubmit={handleOwnerLogin} className="space-y-3">
                  <input
                    type="password"
                    placeholder="PIN Code"
                    className="w-full p-3 border border-emerald-200 rounded-xl text-center text-xl font-bold tracking-widest focus:ring-2 focus:ring-emerald-500 outline-none bg-white text-emerald-800 placeholder:text-emerald-200 placeholder:font-normal placeholder:tracking-normal"
                    value={pass}
                    autoFocus
                    onChange={(e) => {
                      setPass(e.target.value);
                      setError('');
                    }}
                  />
                  {error && (
                    <p className="text-red-500 text-xs bg-red-50 p-2 rounded-lg font-bold">
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-all"
                  >
                    เข้าสู่ระบบ
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        <div className="text-xs text-gray-400 pt-8">
          © 2025 Chanpha Resort Management
        </div>
      </div>
    </div>
  );
};

// Custom Tooltip for Revenue Chart
const CustomRevenueTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white p-3 border rounded shadow-lg text-sm">
        <p className="font-bold text-gray-800">{data.name}</p>
        <p className="text-emerald-600 font-bold">
          รายได้: {data.value.toLocaleString()} ฿
        </p>
        <p className="text-gray-500">จำนวน: {data.totalNights} คืน</p>
      </div>
    );
  }
  return null;
};

export default function App() {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);

  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [currentView, setCurrentView] = useState('dashboard');
  const [selectedDate, setSelectedDate] = useState(formatDate(new Date()));

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);

  const [notification, setNotification] = useState(null);
  const [loading, setLoading] = useState(true);

  const [reportMonth, setReportMonth] = useState(
    formatDate(new Date()).slice(0, 7)
  );
  const [reportSelectedDay, setReportSelectedDay] = useState(null);
  const [isReportDetailOpen, setIsReportDetailOpen] = useState(false);

  const [dynamicCategories, setDynamicCategories] = useState(
    DEFAULT_EXPENSE_CATEGORIES
  );
  const [payeeHistory, setPayeeHistory] = useState([]);
  const [isRoomSettingsOpen, setIsRoomSettingsOpen] = useState(false);
  const [roomForm, setRoomForm] = useState({
    id: '',
    name: '',
    type: '',
    price: '',
  });

  const [isLineModalOpen, setIsLineModalOpen] = useState(false);
  const [lineMessage, setLineMessage] = useState('');
  const [isBookingSummaryOpen, setIsBookingSummaryOpen] = useState(false);
  const [bookingSummaryText, setBookingSummaryText] = useState('');

  const [isEditingDetails, setIsEditingDetails] = useState(false);

  const initialBookingForm = {
    id: '',
    docNo: '',
    checkInDocNo: '',
    guestName: '',
    phone: '',
    checkInDate: '',
    checkOutDate: '',
    nights: 1,
    deposit: 0,
    roomPrice: 0,
    note: '',
    keyDeposit: 100,
    extraBedPrice: 0,
    totalPaid: 0,
    paymentMethod: 'เงินสด',
    selectedAdditionalRooms: [],
    groupCheckInRooms: [],
    currentPayment: 0,
  };
  const [formData, setFormData] = useState(initialBookingForm);

  const initialExpenseForm = {
    docNo: '',
    title: '',
    amount: '',
    category: 'ของใช้สิ้นเปลือง (สบู่/ทิชชู่)',
    date: formatDate(new Date()),
    note: '',
    payee: '',
    paymentMethod: 'เงินสด',
    customCategory: '',
  };
  const [expenseForm, setExpenseForm] = useState(initialExpenseForm);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseModalMode, setExpenseModalMode] = useState('create');

  // Guest History
  const guestHistory = useMemo(() => {
    const uniqueMap = new Map();
    bookings.forEach((b) => {
      if (b.guestName && b.phone)
        uniqueMap.set(b.guestName.trim(), b.phone.trim());
    });
    return Array.from(uniqueMap.entries()).map(([name, phone]) => ({
      name,
      phone,
    }));
  }, [bookings]);

  // --- Auth & Data ---
  useEffect(() => {
    const init = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token)
        await signInWithCustomToken(auth, __initial_auth_token);
      else await signInAnonymously(auth);
    };
    init();
    return onAuthStateChanged(auth, setUser);
  }, []);

  useEffect(() => {
    if (!user) return;
    const qRooms = query(
      collection(db, 'artifacts', appId, 'public', 'data', 'rooms')
    );
    const unsubRooms = onSnapshot(qRooms, async (snapshot) => {
      if (snapshot.empty) {
        await Promise.all(
          DEFAULT_ROOM_SEEDS.map((r) =>
            setDoc(
              doc(db, 'artifacts', appId, 'public', 'data', 'rooms', r.id),
              r
            )
          )
        );
        setLoading(false);
      } else {
        setRooms(
          snapshot.docs
            .map((doc) => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) =>
              a.id.localeCompare(b.id, undefined, { numeric: true })
            )
        );
        setLoading(false);
      }
    });
    const qBookings = query(
      collection(db, 'artifacts', appId, 'public', 'data', 'bookings')
    );
    const unsubBookings = onSnapshot(qBookings, (snapshot) =>
      setBookings(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })))
    );
    const qExpenses = query(
      collection(db, 'artifacts', appId, 'public', 'data', 'expenses')
    );
    const unsubExpenses = onSnapshot(qExpenses, (snapshot) => {
      const docs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setExpenses(docs);
      setPayeeHistory([...new Set(docs.map((d) => d.payee).filter(Boolean))]);
      setDynamicCategories([
        ...new Set([
          ...DEFAULT_EXPENSE_CATEGORIES,
          ...docs.map((d) => d.category).filter(Boolean),
        ]),
      ]);
    });
    return () => {
      unsubRooms();
      unsubBookings();
      unsubExpenses();
    };
  }, [user]);

  const showNotification = (msg, type = 'success') => {
    setNotification({ message: msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // --- Logic ---
  const isRoomAvailable = (roomId, start, end, excludeBookingId = null) => {
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    return !bookings.some((b) => {
      if (b.id === excludeBookingId) return false;
      if (b.roomId !== roomId) return false;
      if (b.status === 'cancelled' || b.status === 'checked-out') return false;
      const bStart = new Date(b.checkInDate).getTime();
      const bEnd = new Date(b.checkOutDate).getTime();
      return s < bEnd && e > bStart;
    });
  };

  const checkRoomStatus = (roomId, date) => {
    const targetTime = new Date(date).getTime();
    const todayTime = new Date(formatDate(new Date())).getTime();
    const activeBooking = bookings.find((b) => {
      if (
        b.roomId !== roomId ||
        b.status === 'cancelled' ||
        b.status === 'checked-out'
      )
        return false;
      if (b.status === 'occupied') {
        const end = new Date(b.checkOutDate).getTime();
        const start = new Date(b.checkInDate).getTime();
        if (targetTime >= start && targetTime < end) return true;
        if (targetTime >= end && targetTime <= todayTime) return true;
        if (targetTime === todayTime) return true;
        return false;
      }
      const start = new Date(b.checkInDate).getTime();
      const end = new Date(b.checkOutDate).getTime();
      return targetTime >= start && targetTime < end;
    });
    return activeBooking
      ? { status: activeBooking.status, booking: activeBooking }
      : { status: 'available', booking: null };
  };

  const calculateGroupFinancials = () => {
    const targetBookings =
      formData.groupCheckInRooms.length > 0
        ? bookings.filter((b) => formData.groupCheckInRooms.includes(b.id))
        : [];
    let grandTotalRoomPrice = 0;
    let grandTotalDeposit = 0;
    let previousTotalPaid = 0;

    targetBookings.forEach((b) => {
      const n = calculateNights(b.checkInDate, b.checkOutDate);
      grandTotalRoomPrice += b.roomPrice * n;
      grandTotalDeposit += b.deposit || 0;
      previousTotalPaid += b.totalPaid || 0;
    });

    const extra = Number(formData.extraBedPrice);
    const keyDep = Number(formData.keyDeposit);
    const totalBill = grandTotalRoomPrice + extra + keyDep;
    const alreadyPaid = grandTotalDeposit + previousTotalPaid;
    const remainingToCollect = totalBill - alreadyPaid;
    return {
      totalBill,
      remainingToCollect,
      grandTotalDeposit,
      grandTotalRoomPrice,
      count: targetBookings.length,
      alreadyPaid,
    };
  };

  const calculateSingleFinancials = () => {
    const nights = calculateNights(formData.checkInDate, formData.checkOutDate);
    const roomTotal = Number(formData.roomPrice) * nights;
    const grandTotal =
      roomTotal + Number(formData.extraBedPrice) + Number(formData.keyDeposit);
    const previouslyPaid =
      Number(formData.deposit) + Number(formData.totalPaid);
    const remainingToCollect = grandTotal - previouslyPaid;
    return {
      nights,
      roomTotal,
      grandTotal,
      remainingToCollect,
      previouslyPaid,
    };
  };

  const handleRoomClick = (room, status, booking) => {
    setSelectedRoom(room);
    if (status === 'available') {
      const nextDay = new Date(selectedDate);
      nextDay.setDate(nextDay.getDate() + 1);
      setFormData({
        ...initialBookingForm,
        checkInDate: selectedDate,
        checkOutDate: formatDate(nextDay),
        nights: 1,
        roomPrice: room.price,
        deposit: 0,
        docNo: '',
        checkInDocNo: '',
        selectedAdditionalRooms: [],
        groupCheckInRooms: [],
      });
      setIsBookingModalOpen(true);
    } else {
      const groupBookings = bookings.filter(
        (b) =>
          b.docNo === booking.docNo &&
          b.status === booking.status &&
          b.id !== booking.id
      );
      const allGroupIds = [booking.id, ...groupBookings.map((b) => b.id)];
      const nights = calculateNights(booking.checkInDate, booking.checkOutDate);
      setFormData({
        ...initialBookingForm,
        ...booking,
        id: booking.id,
        checkInDate: booking.checkInDate,
        checkOutDate: booking.checkOutDate,
        nights,
        deposit: Number(booking.deposit),
        roomPrice: Number(booking.roomPrice),
        keyDeposit: booking.keyDeposit
          ? Number(booking.keyDeposit)
          : 100 * allGroupIds.length,
        selectedAdditionalRooms: [],
        groupCheckInRooms: allGroupIds,
        currentPayment: 0,
      });
      if (status === 'booked') setIsBookingModalOpen(true);
      else setIsCheckInModalOpen(true);
    }
  };

  const handleGuestNameChange = (e) => {
    const val = e.target.value;
    const match = guestHistory.find((g) => g.name === val);
    setFormData((prev) => ({
      ...prev,
      guestName: val,
      phone: match ? match.phone : prev.phone,
    }));
  };

  const handleDateChange = (field, value) => {
    if (field === 'checkInDate') {
      const newCheckout = addDays(value, formData.nights);
      setFormData((prev) => ({
        ...prev,
        checkInDate: value,
        checkOutDate: newCheckout,
      }));
    } else if (field === 'nights') {
      const n = parseInt(value) || 1;
      const newCheckout = addDays(formData.checkInDate, n);
      setFormData((prev) => ({
        ...prev,
        nights: n,
        checkOutDate: newCheckout,
      }));
    } else if (field === 'checkOutDate') {
      const n = calculateNights(formData.checkInDate, value);
      setFormData((prev) => ({
        ...prev,
        checkOutDate: value,
        nights: n > 0 ? n : 1,
      }));
    }
  };

  const openLineReport = () => {
    const occupiedList = [];
    const bookedList = [];
    const availableList = [];
    rooms.forEach((r) => {
      const { status, booking } = checkRoomStatus(r.id, selectedDate);
      if (status === 'occupied')
        occupiedList.push(`${r.name} (${booking?.guestName})`);
      else if (status === 'booked')
        bookedList.push(`${r.name} (${booking?.guestName})`);
      else availableList.push(r.name);
    });
    const message = `สรุปห้องพัก "จันผารีสอร์ท" \nวันที่: ${selectedDate}\n--------------------\n✅ ว่าง (${
      availableList.length
    }):\n${
      availableList.length > 0 ? availableList.join(', ') : '-'
    }\n\n🏠 เข้าพัก (${occupiedList.length}):\n${
      occupiedList.length > 0 ? occupiedList.join('\n') : '-'
    }\n\n📒 จองไว้ (${bookedList.length}):\n${
      bookedList.length > 0 ? bookedList.join('\n') : '-'
    }\n--------------------`;
    setLineMessage(message);
    setIsLineModalOpen(true);
  };

  const copyToClipboard = (text) => {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.top = '0';
      textArea.style.left = '0';
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      if (successful) showNotification('คัดลอกแล้ว');
      else showNotification('คัดลอกไม่สำเร็จ', 'error');
    } catch (err) {
      showNotification('เกิดข้อผิดพลาด', 'error');
    }
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    if (!roomForm.id || !roomForm.name || !roomForm.price)
      return alert('กรุณากรอกข้อมูลให้ครบ');
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'rooms', roomForm.id),
        { ...roomForm, price: Number(roomForm.price) }
      );
      showNotification('บันทึกห้องพักแล้ว');
      setRoomForm({ id: '', name: '', type: '', price: '' });
    } catch (error) {
      showNotification('เกิดข้อผิดพลาด', 'error');
    }
  };
  const handleDeleteRoom = async (rid) => {
    if (!confirm('ยืนยันลบห้องนี้?')) return;
    try {
      await deleteDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'rooms', rid)
      );
      showNotification('ลบห้องพักสำเร็จ');
    } catch (e) {
      showNotification('ลบไม่สำเร็จ', 'error');
    }
  };

  const handleBookingSave = async (e) => {
    e.preventDefault();
    if (!user) return;

    if (!formData.guestName || !formData.phone)
      return alert('กรุณากรอกชื่อและเบอร์โทรศัพท์');

    if (!formData.id) {
      if (
        !isRoomAvailable(
          selectedRoom.id,
          formData.checkInDate,
          formData.checkOutDate
        )
      )
        return alert(`ห้อง ${selectedRoom.name} ไม่ว่างในช่วงเวลานี้`);
      for (const rid of formData.selectedAdditionalRooms) {
        if (!isRoomAvailable(rid, formData.checkInDate, formData.checkOutDate))
          return alert(`ห้องไม่ว่างในช่วงเวลานี้`);
      }
    } else {
      if (
        !isRoomAvailable(
          selectedRoom.id,
          formData.checkInDate,
          formData.checkOutDate,
          formData.id
        )
      )
        return alert(`ห้องไม่ว่างในช่วงเวลานี้`);
    }

    const nights = calculateNights(formData.checkInDate, formData.checkOutDate);
    const commonData = {
      guestName: formData.guestName,
      phone: formData.phone,
      checkInDate: formData.checkInDate,
      checkOutDate: formData.checkOutDate,
      nights,
      note: formData.note,
      updatedAt: Timestamp.now(),
      updatedBy: user.uid,
    };

    try {
      if (!formData.id) {
        const depositDocNo = generateSequentialDocNo(
          'BK',
          formData.checkInDate,
          bookings
        );
        const roomsToBook = [
          selectedRoom.id,
          ...formData.selectedAdditionalRooms,
        ];
        const batchPromises = roomsToBook.map((rId, index) => {
          const rConfig = rooms.find((r) => r.id === rId);
          return addDoc(
            collection(db, 'artifacts', appId, 'public', 'data', 'bookings'),
            {
              ...commonData,
              roomId: rConfig.id,
              roomName: rConfig.name,
              roomPrice: rConfig.price,
              totalPrice: rConfig.price * nights,
              deposit: index === 0 ? Number(formData.deposit) : 0,
              docNo: depositDocNo,
              checkInDocNo: '',
              status: 'booked',
              createdAt: Timestamp.now(),
              keyDeposit: 0,
              extraBedPrice: 0,
              totalPaid: 0,
              paymentMethod: 'เงินสด',
            }
          );
        });
        await Promise.all(batchPromises);
        const summary = `ยืนยันการจองห้องพัก\nคุณ: ${
          formData.guestName
        }\nห้อง: ${roomsToBook
          .map((id) => rooms.find((r) => r.id === id).name)
          .join(', ')}\nเข้าพัก: ${
          formData.checkInDate
        } (${nights} คืน)\nยอดมัดจำ: ${
          formData.deposit
        } บาท\nเลขที่: ${depositDocNo}`;
        setBookingSummaryText(summary);
        setIsBookingSummaryOpen(true);
        setIsBookingModalOpen(false);
      } else {
        const roomsToBook = [...formData.selectedAdditionalRooms];
        if (roomsToBook.length > 0) {
          const depositDocNo = formData.docNo;
          const batchPromises = roomsToBook.map((rId) => {
            const rConfig = rooms.find((r) => r.id === rId);
            return addDoc(
              collection(db, 'artifacts', appId, 'public', 'data', 'bookings'),
              {
                ...commonData,
                roomId: rConfig.id,
                roomName: rConfig.name,
                roomPrice: rConfig.price,
                totalPrice: rConfig.price * nights,
                deposit: 0,
                docNo: depositDocNo,
                checkInDocNo: '',
                status: 'booked',
                createdAt: Timestamp.now(),
                keyDeposit: 0,
                extraBedPrice: 0,
                totalPaid: 0,
                paymentMethod: 'เงินสด',
              }
            );
          });
          await Promise.all(batchPromises);
        }
        await updateDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'bookings',
            formData.id
          ),
          {
            ...commonData,
            roomPrice: Number(formData.roomPrice),
            totalPrice: Number(formData.roomPrice) * nights,
            deposit: Number(formData.deposit),
          }
        );
        showNotification('อัปเดตข้อมูลการจองสำเร็จ');
        setIsBookingModalOpen(false);
      }
    } catch (error) {
      console.error(error);
      showNotification('เกิดข้อผิดพลาด', 'error');
    }
  };

  const handleCheckInSave = async () => {
    if (!user) return;
    const newRcDocNo =
      formData.checkInDocNo ||
      generateSequentialDocNo('RC', formatDate(new Date()), bookings);
    const paymentInHand = Number(formData.currentPayment);

    try {
      if (formData.groupCheckInRooms.length > 1) {
        const allGroupBookings = bookings.filter((b) =>
          formData.groupCheckInRooms.includes(b.id)
        );
        let remainingPool =
          allGroupBookings.reduce((sum, b) => sum + (b.totalPaid || 0), 0) +
          paymentInHand;
        const updates = allGroupBookings.map((b) => {
          const nights = calculateNights(b.checkInDate, b.checkOutDate);
          const roomCost = b.roomPrice * nights;
          let allocated = 0;
          if (remainingPool >= roomCost) {
            allocated = roomCost;
            remainingPool -= roomCost;
          } else {
            allocated = remainingPool;
            remainingPool = 0;
          }
          return { id: b.id, allocated, isPrimary: b.id === formData.id };
        });
        const primaryUpdate = updates.find((u) => u.isPrimary);
        if (primaryUpdate) primaryUpdate.allocated += remainingPool;
        const batch = updates.map((u) =>
          updateDoc(
            doc(db, 'artifacts', appId, 'public', 'data', 'bookings', u.id),
            {
              status: 'occupied',
              checkInTime: Timestamp.now(),
              checkInDocNo: newRcDocNo,
              totalPaid: u.allocated,
              keyDeposit: u.isPrimary ? Number(formData.keyDeposit) : 0,
              extraBedPrice: u.isPrimary ? Number(formData.extraBedPrice) : 0,
              paymentMethod: formData.paymentMethod,
            }
          )
        );
        await Promise.all(batch);
      } else {
        const newTotalPaid = Number(formData.totalPaid) + paymentInHand;
        await updateDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'bookings',
            formData.id
          ),
          {
            status: 'occupied',
            checkInTime: Timestamp.now(),
            checkInDocNo: newRcDocNo,
            keyDeposit: Number(formData.keyDeposit),
            extraBedPrice: Number(formData.extraBedPrice),
            totalPaid: newTotalPaid,
            paymentMethod: formData.paymentMethod,
          }
        );
      }
      showNotification(`บันทึกรายการเรียบร้อย`);
      setIsCheckInModalOpen(false);
    } catch (err) {
      console.error(err);
      showNotification('เกิดข้อผิดพลาด', 'error');
    }
  };

  const handleCheckout = async () => {
    if (!formData.id) return;
    const today = formatDate(new Date());
    const originalCheckout = formData.checkOutDate;
    const earlyCheckout =
      today < originalCheckout && today >= formData.checkInDate;

    if (earlyCheckout) {
      const newNights = calculateNights(formData.checkInDate, today);
      const actualNights = newNights > 0 ? newNights : 1;
      const newPrice = formData.roomPrice * actualNights;
      if (
        confirm(
          `ลูกค้าคืนห้องก่อนกำหนด (${actualNights} คืน)\nต้องการปรับปรุงยอดเงินค่าห้องเป็น ${newPrice.toLocaleString()} บาท หรือไม่?`
        )
      ) {
        try {
          await updateDoc(
            doc(
              db,
              'artifacts',
              appId,
              'public',
              'data',
              'bookings',
              formData.id
            ),
            {
              checkOutDate: today,
              nights: actualNights,
              totalPrice: newPrice,
              status: 'checked-out',
              checkOutTime: Timestamp.now(),
              keyDepositReturned: true,
            }
          );
          setIsCheckInModalOpen(false);
          showNotification('เช็คเอาท์และปรับปรุงยอดเงินเรียบร้อย ✅');
          return;
        } catch (e) {
          showNotification('เกิดข้อผิดพลาด', 'error');
          return;
        }
      }
    }
    if (
      !confirm(
        `คืนมัดจำกุญแจ ${formData.keyDeposit} บาท แล้ว?\n\nยืนยันเช็คเอาท์?`
      )
    )
      return;
    try {
      await updateDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'bookings', formData.id),
        {
          status: 'checked-out',
          checkOutTime: Timestamp.now(),
          keyDepositReturned: true,
        }
      );
      setIsCheckInModalOpen(false);
      showNotification('เช็คเอาท์เรียบร้อย ✅');
    } catch (error) {
      showNotification('เกิดข้อผิดพลาด', 'error');
    }
  };

  const handleCheckoutSingle = async (bid, keyDep) => {
    if (
      !confirm(
        `ยืนยันเช็คเอาท์ห้องนี้? ${
          keyDep > 0 ? `(อย่าลืมคืนมัดจำ ${keyDep} บาท)` : ''
        }`
      )
    )
      return;
    try {
      await updateDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'bookings', bid),
        {
          status: 'checked-out',
          checkOutTime: Timestamp.now(),
          keyDepositReturned: true,
        }
      );
      showNotification('เช็คเอาท์เรียบร้อย ✅');
    } catch (error) {
      showNotification('เกิดข้อผิดพลาด', 'error');
    }
  };

  const handleDeleteBooking = async () => {
    if (!confirm('ต้องการยกเลิกการจองนี้หรือไม่?')) return;
    try {
      await deleteDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'bookings', formData.id)
      );
      setIsBookingModalOpen(false);
      showNotification('ยกเลิกการจองสำเร็จ');
    } catch (error) {
      showNotification('เกิดข้อผิดพลาด', 'error');
    }
  };

  const goToCheckIn = () => {
    setIsBookingModalOpen(false);
    setTimeout(() => setIsCheckInModalOpen(true), 100);
  };

  const openExpenseModal = (expense = null) => {
    if (expense) {
      setExpenseModalMode('edit');
      setExpenseForm({
        ...initialExpenseForm,
        ...expense,
        amount: expense.amount,
        customCategory: '',
      });
    } else {
      setExpenseModalMode('create');
      setExpenseForm({ ...initialExpenseForm, docNo: '', customCategory: '' });
    }
    setIsExpenseModalOpen(true);
  };
  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;
    const finalCategory =
      expenseForm.category === 'เพิ่มหมวดหมู่ใหม่...'
        ? expenseForm.customCategory
        : expenseForm.category;
    if (!finalCategory) return alert('ระบุหมวดหมู่');
    const payload = {
      ...expenseForm,
      amount: Number(expenseForm.amount),
      category: finalCategory,
      updatedAt: Timestamp.now(),
      updatedBy: user.uid,
    };
    delete payload.customCategory;
    try {
      if (expenseModalMode === 'create') {
        const newDocNo = generateSequentialDocNo(
          'EX',
          expenseForm.date,
          expenses
        );
        await addDoc(
          collection(db, 'artifacts', appId, 'public', 'data', 'expenses'),
          { ...payload, docNo: newDocNo, createdAt: Timestamp.now() }
        );
        showNotification(`บันทึกรายจ่ายสำเร็จ`);
      } else {
        await updateDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'expenses',
            expenseForm.id
          ),
          payload
        );
        showNotification('แก้ไขสำเร็จ');
      }
      setIsExpenseModalOpen(false);
    } catch (e) {}
  };
  const handleDeleteExpense = async () => {
    if (confirm('ลบ?')) {
      await deleteDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'expenses',
          expenseForm.id
        )
      );
      setIsExpenseModalOpen(false);
    }
  };

  // Report Logic
  const reportData = useMemo(() => {
    const targetMonth = reportMonth;
    const dailyRevenue = {};
    const daysInMonth = new Date(
      Number(targetMonth.split('-')[0]),
      Number(targetMonth.split('-')[1]),
      0
    ).getDate();
    for (let i = 1; i <= daysInMonth; i++)
      dailyRevenue[`${targetMonth}-${String(i).padStart(2, '0')}`] = 0;
    let monthlyRevenue = 0,
      monthlyExpense = 0;
    const roomRevenue = {},
      reportBookings = [],
      reportExpenses = [],
      expenseCats = {};

    Object.keys(dailyRevenue).forEach((dayDate) => {
      const targetTime = new Date(dayDate).getTime();
      bookings.forEach((b) => {
        if (b.status === 'occupied' || b.status === 'checked-out') {
          const start = new Date(b.checkInDate).getTime();
          const end = new Date(b.checkOutDate).getTime();
          if (targetTime >= start && targetTime < end) {
            const totalRoomRev = (b.totalPrice || 0) + (b.extraBedPrice || 0);
            const nights = b.nights || 1;
            const dailyAvg = totalRoomRev / nights;
            dailyRevenue[dayDate] += dailyAvg;
          }
        }
      });
      monthlyRevenue += dailyRevenue[dayDate];
    });

    bookings.forEach((b) => {
      if (
        b.checkInDate.startsWith(targetMonth) &&
        (b.status === 'occupied' || b.status === 'checked-out')
      ) {
        const revenue = (b.totalPrice || 0) + (b.extraBedPrice || 0);
        roomRevenue[b.roomName] = (roomRevenue[b.roomName] || 0) + revenue;
        reportBookings.push({
          Type: 'รายได้',
          DocNo: b.checkInDocNo || b.docNo,
          Date: b.checkInDate,
          Room: b.roomName,
          Customer: b.guestName,
          Amount: revenue,
        });
      }
    });

    expenses.forEach((ex) => {
      if (ex.date.startsWith(targetMonth)) {
        monthlyExpense += ex.amount;
        reportExpenses.push({ ...ex });
        expenseCats[ex.category] = (expenseCats[ex.category] || 0) + ex.amount;
      }
    });

    const roomPieData = Object.keys(roomRevenue)
      .map((name) => ({ name, value: roomRevenue[name] }))
      .sort((a, b) => b.value - a.value);
    roomPieData.forEach((item) => {
      let nights = 0;
      bookings.forEach((b) => {
        if (
          b.roomName === item.name &&
          b.checkInDate.startsWith(targetMonth) &&
          (b.status === 'occupied' || b.status === 'checked-out')
        )
          nights += b.nights || 0;
      });
      item.totalNights = nights;
    });

    return {
      monthlyRevenue,
      monthlyExpense,
      netProfit: monthlyRevenue - monthlyExpense,
      lineData: Object.keys(dailyRevenue)
        .sort()
        .map((date) => ({
          date: date.split('-')[2],
          revenue: dailyRevenue[date],
        })),
      roomPieData,
      expensePieData: Object.keys(expenseCats).map((name) => ({
        name,
        value: expenseCats[name],
      })),
      reportBookings,
      reportExpenses,
    };
  }, [bookings, expenses, reportMonth]);

  const dailyDetails = useMemo(() => {
    if (!reportSelectedDay) return [];
    const targetTime = new Date(reportSelectedDay).getTime();
    const details = [];
    bookings.forEach((b) => {
      if (b.status === 'occupied' || b.status === 'checked-out') {
        const start = new Date(b.checkInDate).getTime();
        const end = new Date(b.checkOutDate).getTime();
        if (targetTime >= start && targetTime < end) {
          const totalRoomRev = (b.totalPrice || 0) + (b.extraBedPrice || 0);
          const nights = b.nights || 1;
          const dailyAvg = totalRoomRev / nights;
          details.push({
            room: b.roomName,
            guest: b.guestName,
            amount: dailyAvg,
          });
        }
      }
    });
    return details.sort((a, b) => {
      const roomA = a.room.replace(/\D/g, '');
      const roomB = b.room.replace(/\D/g, '');
      if (roomA && roomB) return parseInt(roomA) - parseInt(roomB);
      return a.room.localeCompare(b.room);
    });
  }, [bookings, reportSelectedDay]);

  const dashboardStats = useMemo(() => {
    const occupied = bookings.filter((b) => {
      if (b.status === 'occupied') {
        const { status } = checkRoomStatus(b.roomId, selectedDate);
        return status === 'occupied';
      }
      return false;
    }).length;
    const booked = bookings.filter(
      (b) => checkRoomStatus(b.roomId, selectedDate).status === 'booked'
    ).length;
    const total = rooms.length;
    return { total, occupied, booked, available: total - occupied - booked };
  }, [bookings, rooms, selectedDate]);

  if (loading)
    return (
      <div className="h-screen flex items-center justify-center text-emerald-600">
        กำลังโหลด...
      </div>
    );
  if (!role) return <LoginScreen onLogin={setRole} />;

  const availableRoomsForAdd = rooms.filter((r) => {
    if (r.id === selectedRoom?.id) return false;
    return isRoomAvailable(r.id, formData.checkInDate, formData.checkOutDate);
  });

  const fin =
    formData.groupCheckInRooms.length > 1
      ? calculateGroupFinancials()
      : calculateSingleFinancials();
  const isGroupCheckIn = formData.groupCheckInRooms.length > 1;
  const grandTotal = isGroupCheckIn ? fin.totalBill : fin.grandTotal;
  const alreadyPaid = isGroupCheckIn ? fin.alreadyPaid : fin.previouslyPaid;
  const remainingBalance = grandTotal - alreadyPaid;
  const remainingAfterCurrentPay =
    remainingBalance - Number(formData.currentPayment);
  const createTotalRoomCost = formData.selectedAdditionalRooms.reduce(
    (sum, id) => {
      const r = rooms.find((rm) => rm.id === id);
      return sum + (r ? r.price : 0);
    },
    Number(formData.roomPrice)
  );
  const createGrandTotal = createTotalRoomCost * formData.nights;
  const currentBookingStatus = bookings.find(
    (b) => b.id === formData.id
  )?.status;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 pb-20 font-sans">
      {notification && (
        <div
          className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg z-[60] text-white ${
            notification.type === 'error' ? 'bg-red-500' : 'bg-green-600'
          }`}
        >
          {notification.message}
        </div>
      )}

      <header className="bg-emerald-700 text-white shadow-lg sticky top-0 z-40">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-white text-emerald-700 p-1.5 rounded font-bold text-lg">
              CR
            </div>
            <h1 className="text-lg md:text-xl font-bold">
              จันผารีสอร์ต{' '}
              <span className="text-xs font-normal opacity-80 bg-emerald-800 px-2 py-0.5 rounded-full ml-2">
                {role === 'owner' ? 'เจ้าของ' : 'ทีมงาน'}
              </span>
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex bg-emerald-800 rounded-lg p-1 gap-1">
              <button
                onClick={() => setCurrentView('dashboard')}
                className={`px-3 py-1.5 rounded text-sm font-medium flex items-center gap-1 ${
                  currentView === 'dashboard'
                    ? 'bg-white text-emerald-800'
                    : 'text-emerald-200'
                }`}
              >
                <Calendar size={16} />{' '}
                <span className="hidden md:inline">หน้าหลัก</span>
              </button>
              <button
                onClick={() => setCurrentView('expenses')}
                className={`px-3 py-1.5 rounded text-sm font-medium flex items-center gap-1 ${
                  currentView === 'expenses'
                    ? 'bg-white text-emerald-800'
                    : 'text-emerald-200'
                }`}
              >
                <Wallet size={16} />{' '}
                <span className="hidden md:inline">รายจ่าย</span>
              </button>
              {role === 'owner' && (
                <button
                  onClick={() => setCurrentView('report')}
                  className={`px-3 py-1.5 rounded text-sm font-medium flex items-center gap-1 ${
                    currentView === 'report'
                      ? 'bg-white text-emerald-800'
                      : 'text-emerald-200'
                  }`}
                >
                  <BarChart2 size={16} />{' '}
                  <span className="hidden md:inline">รายงาน</span>
                </button>
              )}
            </div>
            {role === 'owner' && (
              <button
                onClick={() => setIsRoomSettingsOpen(true)}
                className="p-2 bg-emerald-600 rounded-lg hover:bg-emerald-500"
              >
                <Settings size={18} />
              </button>
            )}
            <button
              onClick={() => setRole(null)}
              className="p-2 bg-red-500/80 text-white rounded-lg hover:bg-red-500 ml-2"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <div className="container mx-auto p-4">
        {currentView === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-gray-400">
                <p className="text-gray-500 text-xs">ห้องทั้งหมด</p>
                <p className="text-2xl font-bold">{dashboardStats.total}</p>
              </div>
              <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-green-500">
                <p className="text-gray-500 text-xs">ว่าง</p>
                <p className="text-2xl font-bold text-green-600">
                  {dashboardStats.available}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-yellow-400">
                <p className="text-gray-500 text-xs">จองวันนี้</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {dashboardStats.booked}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-blue-500">
                <p className="text-gray-500 text-xs">เข้าพัก</p>
                <p className="text-2xl font-bold text-blue-600">
                  {dashboardStats.occupied}
                </p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => {
                    const d = new Date(selectedDate);
                    d.setDate(d.getDate() - 1);
                    setSelectedDate(formatDate(d));
                  }}
                  className="p-2 hover:bg-gray-200 rounded text-gray-600"
                >
                  ◀
                </button>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-transparent font-bold text-emerald-700 outline-none text-center px-2"
                />
                <button
                  onClick={() => {
                    const d = new Date(selectedDate);
                    d.setDate(d.getDate() + 1);
                    setSelectedDate(formatDate(d));
                  }}
                  className="p-2 hover:bg-gray-200 rounded text-gray-600"
                >
                  ▶
                </button>
              </div>
              <button
                onClick={openLineReport}
                className="bg-green-600 text-white px-3 py-2 rounded-lg shadow-sm text-xs flex items-center gap-1 hover:bg-green-700"
              >
                <MessageSquare size={14} /> สรุป LINE
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {rooms.map((room) => {
                const { status, booking } = checkRoomStatus(
                  room.id,
                  selectedDate
                );
                let cardClass =
                  'bg-white border-gray-200 hover:border-emerald-400';
                let statusColor = 'bg-gray-200';
                let statusLabel = 'ว่าง';
                const isOverstay =
                  status === 'occupied' &&
                  new Date(selectedDate) >= new Date(booking?.checkOutDate) &&
                  selectedDate !== booking?.checkOutDate;
                if (status === 'booked') {
                  cardClass = 'bg-yellow-50 border-yellow-400';
                  statusColor = 'bg-yellow-400';
                  statusLabel = 'จอง';
                }
                if (status === 'occupied') {
                  cardClass = 'bg-blue-50 border-blue-500';
                  statusColor = 'bg-blue-500';
                  statusLabel = 'พัก';
                }
                if (isOverstay) {
                  cardClass = 'bg-red-50 border-red-500';
                  statusColor = 'bg-red-500';
                  statusLabel = 'เกิน';
                }
                return (
                  <div
                    key={room.id}
                    onClick={() => handleRoomClick(room, status, booking)}
                    className={`relative p-4 rounded-xl border-4 shadow-sm cursor-pointer transition-all hover:shadow-md h-44 flex flex-col justify-between ${cardClass}`}
                  >
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-lg text-gray-800">
                        {room.name}
                      </span>
                      <div
                        className={`px-3 py-1 rounded-full text-white text-xs font-bold shadow-sm ${statusColor}`}
                      >
                        {statusLabel}
                      </div>
                    </div>
                    <div className="mt-2 flex flex-col items-center justify-center h-full">
                      {status === 'available' ? (
                        <>
                          <span className="text-2xl font-extrabold text-emerald-600">
                            {room.price}
                          </span>
                          <span className="text-xs text-gray-400">บาท</span>
                          <div className="mt-2 text-emerald-600 flex items-center gap-1 text-xs font-bold">
                            <Plus size={14} /> จองห้อง
                          </div>
                        </>
                      ) : (
                        <div className="text-center w-full">
                          <p className="font-bold text-lg text-gray-800 truncate">
                            {booking.guestName}
                          </p>
                          <p className="text-sm text-gray-600">
                            {booking.phone}
                          </p>
                          {status === 'booked' && (
                            <p className="text-xs text-yellow-700 mt-1">
                              มัดจำ: {booking.deposit}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {currentView === 'expenses' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <Wallet className="text-emerald-600" /> รายจ่าย
              </h2>
              <button
                onClick={() => openExpenseModal()}
                className="bg-emerald-600 text-white px-4 py-2 rounded-lg shadow hover:bg-emerald-700 flex items-center gap-2"
              >
                <Plus size={18} /> เพิ่มรายจ่าย
              </button>
            </div>
            <div className="bg-white rounded-xl shadow overflow-hidden">
              <table className="w-full text-sm text-left text-gray-600">
                <thead className="bg-gray-50 text-gray-700 uppercase">
                  <tr>
                    <th className="px-4 py-3">เอกสาร</th>
                    <th className="px-4 py-3">วันที่</th>
                    <th className="px-4 py-3">รายการ</th>
                    <th className="px-4 py-3">จ่ายให้</th>
                    <th className="px-4 py-3 text-right">จำนวนเงิน</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses
                    .sort((a, b) => b.docNo.localeCompare(a.docNo))
                    .map((ex) => (
                      <tr
                        key={ex.id}
                        className="border-b hover:bg-gray-50 cursor-pointer"
                        onClick={() => openExpenseModal(ex)}
                      >
                        <td className="px-4 py-3 text-xs text-gray-400 font-mono">
                          {ex.docNo || '-'}
                        </td>
                        <td className="px-4 py-3">{ex.date}</td>
                        <td className="px-4 py-3 font-medium">
                          {ex.title}{' '}
                          <span className="text-gray-400 text-xs block">
                            {ex.category}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {ex.payee}{' '}
                          <span className="bg-gray-100 px-1 rounded">
                            {ex.paymentMethod}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-red-600">
                          -{ex.amount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {currentView === 'report' && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-white p-6 rounded-xl shadow-sm">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <div className="flex items-center gap-4">
                  <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <BarChart2 className="text-emerald-600" /> ผลประกอบการ
                    (เฉลี่ยรายวัน)
                  </h2>
                  <input
                    type="month"
                    value={reportMonth}
                    onChange={(e) => setReportMonth(e.target.value)}
                    className="border rounded-md px-3 py-2 text-gray-700 focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      exportToCSV(
                        reportData.reportBookings,
                        `Income_${reportMonth}`
                      )
                    }
                    className="flex items-center gap-1 text-xs bg-emerald-100 text-emerald-700 px-3 py-2 rounded hover:bg-emerald-200"
                  >
                    <Download size={14} /> รายรับ CSV
                  </button>
                  <button
                    onClick={() =>
                      exportToCSV(
                        reportData.reportExpenses,
                        `Expense_${reportMonth}`
                      )
                    }
                    className="flex items-center gap-1 text-xs bg-red-100 text-red-700 px-3 py-2 rounded hover:bg-red-200"
                  >
                    <Download size={14} /> รายจ่าย CSV
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                  <p className="text-gray-600 mb-1">รายได้ (ตามมูลค่าจริง)</p>
                  <p className="text-2xl font-bold text-emerald-700">
                    ฿
                    {reportData.monthlyRevenue.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}
                  </p>
                </div>
                <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                  <p className="text-gray-600 mb-1">ค่าใช้จ่ายรวม</p>
                  <p className="text-2xl font-bold text-red-700">
                    ฿{reportData.monthlyExpense.toLocaleString()}
                  </p>
                </div>
                <div
                  className={`p-4 rounded-xl border ${
                    reportData.netProfit >= 0
                      ? 'bg-blue-50 border-blue-100'
                      : 'bg-orange-50 border-orange-100'
                  }`}
                >
                  <p className="text-gray-600 mb-1">กำไรสุทธิ</p>
                  <p
                    className={`text-2xl font-bold ${
                      reportData.netProfit >= 0
                        ? 'text-blue-700'
                        : 'text-orange-700'
                    }`}
                  >
                    ฿
                    {reportData.netProfit.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}
                  </p>
                </div>
              </div>
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white border rounded-xl p-4 h-72">
                  <h3 className="text-sm font-bold text-gray-500 mb-4 text-center">
                    แนวโน้มรายได้รายวัน (กดที่จุดเพื่อดูรายละเอียด)
                  </h3>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={reportData.lineData}
                      onClick={(e) => {
                        if (e && e.activePayload) {
                          setReportSelectedDay(
                            `${reportMonth}-${e.activePayload[0].payload.date}`
                          );
                          setIsReportDetailOpen(true);
                        }
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip formatter={(v) => `฿${v.toLocaleString()}`} />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="#10b981"
                        strokeWidth={3}
                        dot={{ r: 4, cursor: 'pointer' }}
                        activeDot={{ r: 8 }}
                        name="รายได้"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="bg-white border rounded-xl p-4 h-72">
                  <h3 className="text-sm font-bold text-gray-500 mb-4 text-center">
                    สัดส่วนค่าใช้จ่าย
                  </h3>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={reportData.expensePieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={({ percent }) =>
                          `${(percent * 100).toFixed(0)}%`
                        }
                      >
                        {reportData.expensePieData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => `฿${v.toLocaleString()}`} />
                      <Legend wrapperStyle={{ fontSize: '10px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="mt-6 bg-white border rounded-xl p-4 h-80">
                <h3 className="text-sm font-bold text-gray-500 mb-4 text-center">
                  รายได้แยกรายห้อง (เรียงตามยอดขาย)
                </h3>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={reportData.roomPieData}
                    layout="vertical"
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={80} />
                    <Tooltip content={<CustomRevenueTooltip />} />
                    <Bar
                      dataKey="value"
                      fill="#8884d8"
                      name="รายได้"
                      barSize={20}
                    >
                      {reportData.roomPieData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={isLineModalOpen}
        onClose={() => setIsLineModalOpen(false)}
        title="ส่งสรุป LINE"
      >
        <div className="space-y-4">
          <div className="bg-gray-100 p-4 rounded text-sm whitespace-pre-wrap font-mono">
            {lineMessage}
          </div>
          <button
            onClick={() => copyToClipboard(lineMessage)}
            className="w-full py-3 bg-green-600 text-white rounded font-bold hover:bg-green-700 flex justify-center items-center gap-2"
          >
            <Copy size={18} /> คัดลอกข้อความ
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={isBookingSummaryOpen}
        onClose={() => setIsBookingSummaryOpen(false)}
        title="บันทึกการจองสำเร็จ"
      >
        <div className="space-y-4">
          <div className="bg-emerald-50 p-4 rounded text-sm whitespace-pre-wrap font-mono border border-emerald-200">
            {bookingSummaryText}
          </div>
          <button
            onClick={() => copyToClipboard(bookingSummaryText)}
            className="w-full py-3 bg-emerald-600 text-white rounded font-bold hover:bg-emerald-700 flex justify-center items-center gap-2"
          >
            <Copy size={18} /> คัดลอกส่งไลน์
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={isReportDetailOpen}
        onClose={() => setIsReportDetailOpen(false)}
        title={`รายละเอียดวันที่ ${reportSelectedDay}`}
      >
        {dailyDetails.length > 0 ? (
          <table className="w-full text-sm text-left">
            <thead className="bg-emerald-50 text-emerald-800">
              <tr>
                <th className="p-2 rounded-l">ห้อง</th>
                <th className="p-2">ลูกค้า</th>
                <th className="p-2 text-right rounded-r">
                  รายได้ (เฉลี่ย/คืน)
                </th>
              </tr>
            </thead>
            <tbody>
              {dailyDetails.map((d, idx) => (
                <tr key={idx} className="border-b">
                  <td className="p-2 font-medium">{d.room}</td>
                  <td className="p-2 text-gray-600">{d.guest}</td>
                  <td className="p-2 text-right font-bold">
                    {d.amount.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}
                  </td>
                </tr>
              ))}
              <tr className="bg-gray-50 font-bold">
                <td colSpan="2" className="p-2 text-right">
                  รวม
                </td>
                <td className="p-2 text-right text-emerald-700">
                  {dailyDetails
                    .reduce((s, c) => s + c.amount, 0)
                    .toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </td>
              </tr>
            </tbody>
          </table>
        ) : (
          <p className="text-center text-gray-400 py-4">ไม่มีรายได้ในวันนี้</p>
        )}
      </Modal>

      <Modal
        isOpen={isRoomSettingsOpen}
        onClose={() => setIsRoomSettingsOpen(false)}
        title="ตั้งค่าห้องพัก"
      >
        <div className="space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-bold text-sm mb-2">เพิ่ม/แก้ไข ห้องพัก</h4>
            <div className="grid grid-cols-3 gap-2 mb-2">
              <input
                placeholder="เลขห้อง"
                className="p-2 border rounded"
                value={roomForm.id}
                onChange={(e) =>
                  setRoomForm({ ...roomForm, id: e.target.value })
                }
              />
              <input
                placeholder="ชื่อห้อง"
                className="p-2 border rounded"
                value={roomForm.name}
                onChange={(e) =>
                  setRoomForm({ ...roomForm, name: e.target.value })
                }
              />
              <input
                placeholder="ราคา"
                type="number"
                className="p-2 border rounded"
                value={roomForm.price}
                onChange={(e) =>
                  setRoomForm({ ...roomForm, price: e.target.value })
                }
              />
            </div>
            <input
              placeholder="ประเภท"
              className="w-full p-2 border rounded mb-2"
              value={roomForm.type}
              onChange={(e) =>
                setRoomForm({ ...roomForm, type: e.target.value })
              }
            />
            <button
              onClick={handleSaveRoom}
              className="w-full py-2 bg-blue-600 text-white rounded font-bold hover:bg-blue-700"
            >
              บันทึกห้อง
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto border-t pt-2">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="text-gray-500 border-b">
                  <th>ID</th>
                  <th>ชื่อ</th>
                  <th>ราคา</th>
                  <th>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b last:border-0 hover:bg-gray-50"
                  >
                    <td className="py-2">{r.id}</td>
                    <td className="font-bold">{r.name}</td>
                    <td>{r.price}</td>
                    <td className="flex gap-2 py-2">
                      <button
                        onClick={() => setRoomForm(r)}
                        className="text-blue-600"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteRoom(r.id)}
                        className="text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        title={
          formData.id ? `แก้ไขการจอง (${formData.docNo})` : `จองห้องพักใหม่`
        }
      >
        <div className="space-y-6 font-sans p-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                <h3 className="text-sm font-bold text-blue-800 mb-3 flex items-center gap-2">
                  <Calendar size={16} /> ข้อมูลการเข้าพัก
                </h3>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        เข้าพัก
                      </label>
                      <input
                        type="date"
                        className="w-full p-2 bg-white border rounded-lg text-sm font-medium"
                        value={formData.checkInDate}
                        onChange={(e) =>
                          handleDateChange('checkInDate', e.target.value)
                        }
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        จำนวนคืน
                      </label>
                      <input
                        type="number"
                        min="1"
                        className="w-full p-2 bg-white border rounded-lg text-sm font-medium text-center"
                        value={formData.nights}
                        onChange={(e) =>
                          handleDateChange('nights', e.target.value)
                        }
                      />
                    </div>
                  </div>
                  <div className="flex justify-between items-center px-1">
                    <span className="text-xs text-gray-500">เช็คเอาท์:</span>
                    <span className="text-sm font-bold text-gray-800">
                      {formData.checkOutDate}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-blue-200">
                    <p className="text-xs font-bold text-gray-600 mb-2">
                      จองพร้อมกัน (ห้องอื่น)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {availableRoomsForAdd.map((r) => (
                        <label
                          key={r.id}
                          className={`cursor-pointer border px-2 py-1 rounded-lg text-xs select-none ${
                            formData.selectedAdditionalRooms.includes(r.id)
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-gray-600 hover:bg-gray-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="hidden"
                            checked={formData.selectedAdditionalRooms.includes(
                              r.id
                            )}
                            onChange={(e) => {
                              if (e.target.checked)
                                setFormData({
                                  ...formData,
                                  selectedAdditionalRooms: [
                                    ...formData.selectedAdditionalRooms,
                                    r.id,
                                  ],
                                });
                              else
                                setFormData({
                                  ...formData,
                                  selectedAdditionalRooms:
                                    formData.selectedAdditionalRooms.filter(
                                      (id) => id !== r.id
                                    ),
                                });
                            }}
                          />
                          {r.name}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                  <User size={16} /> ข้อมูลลูกค้า
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      ชื่อ-สกุล <span className="text-red-500">*</span>
                    </label>
                    <input
                      list="guestList"
                      type="text"
                      className="w-full p-2 border rounded-lg text-sm"
                      value={formData.guestName}
                      onChange={handleGuestNameChange}
                    />
                    <datalist id="guestList">
                      {guestHistory.map((g, i) => (
                        <option key={i} value={g.name}>
                          {g.phone}
                        </option>
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      เบอร์โทรศัพท์ <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      className="w-full p-2 border rounded-lg text-sm"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      หมายเหตุ
                    </label>
                    <input
                      type="text"
                      className="w-full p-2 border rounded-lg text-sm"
                      value={formData.note}
                      onChange={(e) =>
                        setFormData({ ...formData, note: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200">
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-bold text-yellow-800">
                    เงินมัดจำ (รวม):
                  </label>
                  <input
                    type="number"
                    className="w-24 p-2 border border-yellow-300 rounded-lg text-right font-bold bg-white text-yellow-800"
                    value={formData.deposit}
                    onChange={(e) =>
                      setFormData({ ...formData, deposit: e.target.value })
                    }
                  />
                </div>
                {!formData.id && (
                  <div className="pt-2 mt-2 border-t border-yellow-300">
                    <div className="flex justify-between items-center font-bold text-yellow-900 text-sm">
                      <span>
                        ยอดรวมทั้งสิ้น (
                        {formData.selectedAdditionalRooms.length + 1} ห้อง):
                      </span>
                      <span>{createGrandTotal.toLocaleString()} บาท</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="flex gap-3 pt-4 border-t">
            {formData.id && (
              <>
                <button
                  onClick={handleDeleteBooking}
                  className="px-4 py-3 bg-red-50 text-red-600 rounded-xl font-bold hover:bg-red-100 flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={18} /> ยกเลิกการจอง
                </button>
                <button
                  onClick={goToCheckIn}
                  className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 flex justify-center items-center gap-2 shadow-lg shadow-emerald-200 transition-all transform hover:-translate-y-0.5"
                >
                  <LogIn size={18} /> ไปหน้าเช็คอิน
                </button>
              </>
            )}
            <button
              onClick={handleBookingSave}
              className={`py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 flex justify-center items-center gap-2 shadow-lg shadow-blue-200 transition-all transform hover:-translate-y-0.5 ${
                formData.id ? 'px-6' : 'w-full'
              }`}
            >
              <Save size={18} /> {formData.id ? 'บันทึกแก้ไข' : 'บันทึกการจอง'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isCheckInModalOpen}
        onClose={() => setIsCheckInModalOpen(false)}
        title={`เช็คอิน / จัดการห้องพัก (${formData.docNo})`}
        maxWidth="max-w-4xl"
      >
        <div className="space-y-6 font-sans">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="w-full md:w-1/2 space-y-4">
              <div className="bg-white border rounded-xl p-4 shadow-sm">
                <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                  <FileText className="text-blue-600" size={18} />{' '}
                  รายละเอียดห้องพัก
                </h3>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex justify-between">
                    <span>ห้องหลัก:</span>
                    <span className="font-bold text-gray-800">
                      {selectedRoom?.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>ลูกค้า:</span>
                    <span className="font-bold text-gray-800">
                      {formData.guestName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>เข้าพัก:</span>
                    <span>
                      {formData.checkInDate} ({formData.nights} คืน)
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t">
                    <span>สถานะ:</span>
                    <span
                      className={`font-bold px-2 rounded ${
                        bookings.find((b) => b.id === formData.id)?.status ===
                        'occupied'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {bookings.find((b) => b.id === formData.id)?.status ===
                      'occupied'
                        ? 'เข้าพักแล้ว'
                        : 'จองแล้ว'}
                    </span>
                  </div>
                </div>
              </div>
              {formData.groupCheckInRooms.length > 1 && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 shadow-sm">
                  <h3 className="font-bold text-blue-800 mb-2 flex items-center gap-2">
                    <Layers size={18} /> รายการห้องในกลุ่ม (
                    {formData.groupCheckInRooms.length} ห้อง)
                  </h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {formData.groupCheckInRooms.map((bid) => {
                      const b = bookings.find((x) => x.id === bid);
                      if (!b) return null;
                      const isOccupied = b.status === 'occupied';
                      return (
                        <div
                          key={bid}
                          className="flex justify-between items-center bg-white p-2 rounded border border-blue-100 text-sm"
                        >
                          <span className="font-bold text-gray-700">
                            {b.roomName}
                          </span>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs px-2 py-0.5 rounded ${
                                isOccupied
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-yellow-100 text-yellow-700'
                              }`}
                            >
                              {isOccupied ? 'พัก' : 'จอง'}
                            </span>
                            {isOccupied && (
                              <button
                                onClick={() =>
                                  handleCheckoutSingle(b.id, b.keyDeposit)
                                }
                                className="text-xs bg-orange-100 text-orange-600 px-2 py-1 rounded border border-orange-200 hover:bg-orange-200"
                              >
                                คืนห้อง
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="bg-white border rounded-xl p-4 shadow-sm">
                <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                  <Key className="text-yellow-500" size={18} /> ประกันกุญแจ &
                  ความเสียหาย
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-sm text-gray-600">
                      ยอดเงินประกัน (คืนตอนออก)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        className="w-24 p-1.5 border rounded text-right font-bold text-gray-800"
                        value={formData.keyDeposit}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            keyDeposit: e.target.value,
                          })
                        }
                      />
                      <span className="text-sm text-gray-500">บาท</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="w-full md:w-1/2 space-y-4">
              <div className="bg-white border rounded-xl shadow-sm overflow-hidden">
                <div className="bg-gray-50 px-4 py-3 border-b flex justify-between items-center">
                  <h3 className="font-bold text-gray-800 flex items-center gap-2">
                    <CreditCard className="text-green-600" size={18} />{' '}
                    สรุปค่าใช้จ่าย
                  </h3>
                  {fin.remainingToCollect <= 0 && (
                    <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-bold flex items-center gap-1">
                      <CheckCircle size={12} /> ชำระครบ
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span>
                      ค่าห้องพัก ({fin.count || fin.nights}{' '}
                      {fin.count ? 'ห้อง' : 'คืน'})
                    </span>
                    <span className="font-medium">
                      {fin.grandTotalRoomPrice?.toLocaleString() ||
                        fin.roomTotal?.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>ค่าบริการเสริม</span>
                    <input
                      type="number"
                      className="w-20 border-b text-right focus:border-blue-500 outline-none"
                      value={formData.extraBedPrice}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          extraBedPrice: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="flex justify-between text-blue-600">
                    <span>+ เงินประกันกุญแจ</span>
                    <span>{Number(formData.keyDeposit).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-gray-400 border-b pb-2 mb-2">
                    <span>ยอดรวมทั้งสิ้น</span>
                    <span className="font-bold text-gray-600">
                      {fin.totalBill?.toLocaleString() ||
                        fin.grandTotal?.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-green-600">
                    <span>- ชำระแล้ว (มัดจำ+เดิม)</span>
                    <span>
                      -
                      {fin.alreadyPaid?.toLocaleString() ||
                        fin.previouslyPaid?.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-1">
                    <span className="font-bold text-lg text-red-600">
                      ยอดคงเหลือสุทธิ
                    </span>
                    <span className="font-bold text-xl text-red-600">
                      {fin.remainingToCollect?.toLocaleString()} ฿
                    </span>
                  </div>
                </div>
                <div className="bg-blue-50 p-4 border-t border-blue-100">
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm font-bold text-blue-800">
                      รับเงินเพิ่มครั้งนี้
                    </label>
                    <div className="flex gap-1">
                      <button
                        onClick={() =>
                          setFormData({
                            ...formData,
                            currentPayment: fin.remainingToCollect,
                          })
                        }
                        className="text-xs bg-white border border-blue-200 text-blue-600 px-2 py-1 rounded hover:bg-blue-100"
                      >
                        จ่ายเต็ม
                      </button>
                      <button
                        onClick={() =>
                          setFormData({ ...formData, currentPayment: 0 })
                        }
                        className="text-xs bg-white border border-gray-200 text-gray-600 px-2 py-1 rounded hover:bg-gray-50"
                      >
                        จ่ายบางส่วน
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      className="flex-1 p-2 rounded border border-blue-300 text-right font-bold text-lg text-blue-700 focus:ring-2 focus:ring-blue-500 outline-none"
                      value={formData.currentPayment}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          currentPayment: e.target.value,
                        })
                      }
                      placeholder="0"
                    />
                    <button
                      onClick={handleCheckInSave}
                      className="bg-green-600 text-white px-4 rounded-lg font-bold shadow hover:bg-green-700 transition-colors flex items-center gap-1"
                    >
                      <Coins size={18} /> รับเงิน
                    </button>
                  </div>
                  {remainingAfterCurrentPay > 0 && (
                    <p className="text-xs text-orange-600 text-right mt-1 font-medium">
                      * จะเหลือค้างอีก{' '}
                      {remainingAfterCurrentPay.toLocaleString()} บาท
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
          {(currentBookingStatus === 'occupied' ||
            (!isGroupCheckIn && currentBookingStatus === 'occupied')) && (
            <div className="flex justify-end pt-4 border-t">
              <button
                onClick={handleCheckout}
                className="px-6 py-3 bg-orange-500 text-white rounded-xl font-bold shadow-lg hover:bg-orange-600 flex items-center gap-2 transition-transform transform hover:-translate-y-0.5"
              >
                <LogOut size={20} /> เช็คเอาท์ / คืนห้อง
              </button>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        title={expenseModalMode === 'create' ? `บันทึกรายจ่าย` : `แก้ไขรายจ่าย`}
      >
        <form onSubmit={handleExpenseSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block text-gray-700 mb-1">วันที่จ่าย</label>
            <input
              type="date"
              required
              className="w-full p-2 border rounded"
              value={expenseForm.date}
              onChange={(e) =>
                setExpenseForm({ ...expenseForm, date: e.target.value })
              }
            />
          </div>
          <div>
            <label className="block text-gray-700 mb-1">รายการ</label>
            <input
              type="text"
              required
              placeholder="เช่น จ่ายค่าเน็ต 3BB"
              className="w-full p-2 border rounded"
              value={expenseForm.title}
              onChange={(e) =>
                setExpenseForm({ ...expenseForm, title: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-700 mb-1">หมวดหมู่</label>
              <select
                className="w-full p-2 border rounded"
                value={expenseForm.category}
                onChange={(e) =>
                  setExpenseForm({ ...expenseForm, category: e.target.value })
                }
              >
                {dynamicCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="เพิ่มหมวดหมู่ใหม่...">
                  + เพิ่มหมวดหมู่ใหม่...
                </option>
              </select>
              {expenseForm.category === 'เพิ่มหมวดหมู่ใหม่...' && (
                <input
                  type="text"
                  placeholder="ระบุชื่อหมวดหมู่"
                  className="w-full p-2 border rounded mt-2 bg-yellow-50"
                  value={expenseForm.customCategory}
                  onChange={(e) =>
                    setExpenseForm({
                      ...expenseForm,
                      customCategory: e.target.value,
                    })
                  }
                  autoFocus
                />
              )}
            </div>
            <div>
              <label className="block text-gray-700 mb-1">จำนวนเงิน</label>
              <input
                type="number"
                required
                className="w-full p-2 border rounded text-red-600 font-bold"
                value={expenseForm.amount}
                onChange={(e) =>
                  setExpenseForm({ ...expenseForm, amount: e.target.value })
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-700 mb-1">จ่ายให้ใคร</label>
              <input
                list="payees"
                type="text"
                required
                className="w-full p-2 border rounded"
                placeholder="ชื่อผู้รับเงิน"
                value={expenseForm.payee}
                onChange={(e) =>
                  setExpenseForm({ ...expenseForm, payee: e.target.value })
                }
              />
              <datalist id="payees">
                {payeeHistory.map((p, i) => (
                  <option key={i} value={p} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-gray-700 mb-1">ช่องทางจ่าย</label>
              <select
                className="w-full p-2 border rounded"
                value={expenseForm.paymentMethod}
                onChange={(e) =>
                  setExpenseForm({
                    ...expenseForm,
                    paymentMethod: e.target.value,
                  })
                }
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-gray-700 mb-1">หมายเหตุ</label>
            <input
              type="text"
              className="w-full p-2 border rounded"
              value={expenseForm.note}
              onChange={(e) =>
                setExpenseForm({ ...expenseForm, note: e.target.value })
              }
            />
          </div>
          <div className="flex gap-2 pt-2">
            {expenseModalMode === 'edit' && (
              <button
                type="button"
                onClick={handleDeleteExpense}
                className="px-4 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
              >
                ลบ
              </button>
            )}
            <button
              type="submit"
              className="flex-1 py-3 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700"
            >
              {expenseModalMode === 'create' ? 'บันทึกรายจ่าย' : 'อัปเดตข้อมูล'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

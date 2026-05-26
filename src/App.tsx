/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Terminal, 
  UserCircle, 
  Settings, 
  Route, 
  Cpu, 
  Trophy, 
  CheckCircle2, 
  Award, 
  Radar, 
  Cog, 
  FileCode, 
  Lightbulb, 
  Home, 
  User,
  Zap,
  Edit2,
  Plus,
  Trash2,
  Check,
  X,
  RefreshCw,
  Shield,
  ShieldAlert,
  Save,
  ArrowRight,
  Sparkles,
  Key
} from 'lucide-react';
import { 
  useMotionValue, 
  useSpring, 
  useMotionTemplate,
  motion,
  AnimatePresence
} from 'motion/react';

// Firebase imports
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  updatePassword
} from 'firebase/auth';
import { 
  collection, 
  doc, 
  onSnapshot, 
  setDoc, 
  deleteDoc, 
  getDocs, 
  writeBatch,
  serverTimestamp
} from 'firebase/firestore';

// Spotlight hover effect card
function SpotlightCard({ children, className = "" }: { children: React.ReactNode, className?: string }) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  function handleMouseMove({ currentTarget, clientX, clientY }: React.MouseEvent) {
    const { left, top } = currentTarget.getBoundingClientRect();
    mouseX.set(clientX - left);
    mouseY.set(clientY - top);
  }

  return (
    <div 
      className={`glass-card rounded-xl relative group overflow-hidden ${className}`}
      onMouseMove={handleMouseMove}
    >
      <motion.div 
        className="pointer-events-none absolute -inset-px z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: useMotionTemplate`
            radial-gradient(
              350px circle at ${mouseX}px ${mouseY}px,
              rgba(0, 240, 255, 0.1),
              transparent 80%
            )
          `,
        }}
      />
      {children}
    </div>
  );
}

// Initial default state definitions
const INITIAL_TERMINAL_INFO = {
  role: 'Robot Learner',
  level: 'Level 3 Robot Builder',
  mission: 'Line Tracing Challenge',
  skills: '["Coding", "Sensors", "Mechanism"]',
  status: 'Ready to build next robot...'
};

const INITIAL_PERSONAL_INFO = {
  name: 'Kim Robot',
  title: 'Creative Robot Builder',
  bio: 'A robotics learner building creative projects with sensors, coding, mechanisms, and problem-solving skills. Dedicated to mastering automation through hands-on engineering and iterative design.',
  learningStatus: 'Currently Learning Robotics'
};

const INITIAL_JOURNEY_ITEMS = [
  {
    id: 'journey-1',
    year: '2024',
    project: 'Project A-01',
    title: 'Line Tracing Robot Project',
    tags: ['SPIKE PRIME', 'COLOR SENSOR'],
    description: 'Mastered PID control logic for smooth high-speed turns via proportional-integral-derivative algorithms.',
    color: 'secondary'
  },
  {
    id: 'journey-2',
    year: '2023',
    project: 'Competition Beta',
    title: 'Sumo Robot Challenge',
    tags: ['ULTRASONIC', 'GEAR RATIO'],
    description: 'Won 2nd place in regional competition by optimizing traction and programming defensive maneuvers.',
    color: 'primary-container'
  }
];

const INITIAL_TECH_STACK = [
  'Robot Building', 'Spike Prime', 'Pybricks', 'Python Basics', 
  'Line Tracing', 'Color Sensor', 'Ultrasonic Sensor', 
  'Gyro Control', 'Gear Mechanism', 'Motor Control', 
  'Debugging', 'Mission Strategy'
];

const INITIAL_MINDSETS = [
  { id: 'mindset-1', text: 'Problem Solving', checked: true },
  { id: 'mindset-2', text: 'Creative Thinking', checked: true },
  { id: 'mindset-3', text: 'Teamwork', checked: true },
  { id: 'mindset-4', text: 'Presentation', checked: true },
  { id: 'mindset-5', text: 'Persistence', checked: true },
  { id: 'mindset-6', text: 'Debugging Mindset', checked: true }
];

const INITIAL_CERTIFICATES = [
  {
    id: 'cert-1',
    title: 'Line Tracer Badge',
    level: 'LEVEL 1 COMPETENCY',
    iconType: 'award'
  },
  {
    id: 'cert-2',
    title: 'Sensor Explorer Badge',
    level: 'INTERMEDIATE SENSOR LOGIC',
    iconType: 'radar'
  },
  {
    id: 'cert-3',
    title: 'Robot Builder Level 3',
    level: 'ADVANCED MECHANISM DESIGN',
    iconType: 'cog'
  },
  {
    id: 'cert-4',
    title: 'Coding Beginner Certificate',
    level: 'PYBRICKS FUNDAMENTALS',
    iconType: 'file'
  },
  {
    id: 'cert-5',
    title: 'Creative Problem Solver',
    level: 'HACKATHON EXCELLENCE',
    iconType: 'bulb'
  }
];

export default function App() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 25, stiffness: 150 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  function handleMouseMove({ currentTarget, clientX, clientY }: React.MouseEvent) {
    const { left, top } = currentTarget.getBoundingClientRect();
    mouseX.set(clientX - left);
    mouseY.set(clientY - top);
  }

  // --- Firebase User Auth State & Current Admin Detection ---
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  // States to support Passcode updates
  const [showPasscodeModal, setShowPasscodeModal] = useState<boolean>(false);
  const [newPasscode, setNewPasscode] = useState("");
  const [confirmPasscode, setConfirmPasscode] = useState("");
  const [passcodeError, setPasscodeError] = useState("");
  const [passcodeSuccess, setPasscodeSuccess] = useState("");

  useEffect(() => {
    const verifySessionOnBoot = async () => {
      const savedCode = localStorage.getItem("admin_passcode");
      if (savedCode) {
        try {
          await setDoc(doc(db, "portfolio_config", "session"), {
            passcode: savedCode,
            updatedAt: serverTimestamp()
          });
          setIsAdmin(true);
        } catch (err) {
          console.warn("Auto-login session expired or invalid passcode:", err);
          localStorage.removeItem("admin_passcode");
          setIsAdmin(false);
        }
      }
    };
    verifySessionOnBoot();
  }, []);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    if (!loginPassword) {
      setLoginError("비밀번호를 입력해 주세요.");
      return;
    }

    try {
      await setDoc(doc(db, "portfolio_config", "session"), {
        passcode: loginPassword,
        updatedAt: serverTimestamp()
      });
      localStorage.setItem("admin_passcode", loginPassword);
      setIsAdmin(true);
      setShowLoginModal(false);
      setLoginPassword("");
    } catch (err: any) {
      console.error("Passcode sign-in failed:", err);
      setLoginError("로그인 오류: 비밀번호가 공란이거나 일치하지 않습니다.");
    }
  };

  const handlePasscodeChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasscodeError("");
    setPasscodeSuccess("");

    if (!newPasscode) {
      setPasscodeError("새 비밀번호를 입력해 주세요.");
      return;
    }
    if (newPasscode !== confirmPasscode) {
      setPasscodeError("비밀번호가 일치하지 않습니다.");
      return;
    }

    try {
      // Direct update of the passcode document (requires active session matching current passcode)
      await setDoc(doc(db, "portfolio_config", "passcode"), {
        value: newPasscode
      });

      // Update current session with the new passcode
      localStorage.setItem("admin_passcode", newPasscode);
      await setDoc(doc(db, "portfolio_config", "session"), {
        passcode: newPasscode,
        updatedAt: serverTimestamp()
      });

      setPasscodeSuccess("비밀번호가 성공적으로 변경되었습니다.");
      setTimeout(() => {
        setShowPasscodeModal(false);
        setNewPasscode("");
        setConfirmPasscode("");
        setPasscodeSuccess("");
      }, 1500);
    } catch (err: any) {
      console.error("Passcode update failed:", err);
      setPasscodeError("비밀번호 변경 실패: 관리자 권한이 없거나 오류가 발생했습니다.");
    }
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem("admin_passcode");
      setIsAdmin(false);
      await deleteDoc(doc(db, "portfolio_config", "session"));
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  // --- Real-Time State Synced with Firebase doc/collection subscriptions ---
  const [terminalInfo, setTerminalInfo] = useState(() => {
    const cached = localStorage.getItem('portfolio_terminal');
    return cached ? JSON.parse(cached) : INITIAL_TERMINAL_INFO;
  });
  const [personalInfo, setPersonalInfo] = useState(() => {
    const cached = localStorage.getItem('portfolio_personal');
    return cached ? JSON.parse(cached) : INITIAL_PERSONAL_INFO;
  });
  const [journeyItems, setJourneyItems] = useState<any[]>(() => {
    const cached = localStorage.getItem('portfolio_journey');
    return cached ? JSON.parse(cached) : INITIAL_JOURNEY_ITEMS;
  });
  const [techStack, setTechStack] = useState<string[]>(() => {
    const cached = localStorage.getItem('portfolio_tech');
    return cached ? JSON.parse(cached) : INITIAL_TECH_STACK;
  });
  const [mindsets, setMindsets] = useState<any[]>(() => {
    const cached = localStorage.getItem('portfolio_mindsets');
    return cached ? JSON.parse(cached) : INITIAL_MINDSETS;
  });
  const [certificates, setCertificates] = useState<any[]>(() => {
    const cached = localStorage.getItem('portfolio_certs');
    return cached ? JSON.parse(cached) : INITIAL_CERTIFICATES;
  });

  useEffect(() => {
    // 1. Terminal Config Sync
    const stopTerminal = onSnapshot(
      doc(db, "portfolio_config", "terminal"),
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as typeof INITIAL_TERMINAL_INFO;
          setTerminalInfo(data);
          localStorage.setItem('portfolio_terminal', JSON.stringify(data));
        } else {
          setTerminalInfo(INITIAL_TERMINAL_INFO);
          localStorage.setItem('portfolio_terminal', JSON.stringify(INITIAL_TERMINAL_INFO));
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, "portfolio_config/terminal");
      }
    );

    // 2. Personal Intro Sync
    const stopPersonal = onSnapshot(
      doc(db, "portfolio_config", "personal"),
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as typeof INITIAL_PERSONAL_INFO;
          setPersonalInfo(data);
          localStorage.setItem('portfolio_personal', JSON.stringify(data));
        } else {
          setPersonalInfo(INITIAL_PERSONAL_INFO);
          localStorage.setItem('portfolio_personal', JSON.stringify(INITIAL_PERSONAL_INFO));
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, "portfolio_config/personal");
      }
    );

    // 3. Technical Stack Sync
    const stopTech = onSnapshot(
      doc(db, "portfolio_config", "tech"),
      (snapshot) => {
        if (snapshot.exists()) {
          const skills = (snapshot.data() as { skills: string[] }).skills || [];
          setTechStack(skills);
          localStorage.setItem('portfolio_tech', JSON.stringify(skills));
        } else {
          setTechStack(INITIAL_TECH_STACK);
          localStorage.setItem('portfolio_tech', JSON.stringify(INITIAL_TECH_STACK));
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, "portfolio_config/tech");
      }
    );

    // 4. Engineering Journey List Sync
    const stopJourney = onSnapshot(
      collection(db, "journey"),
      (snapshot) => {
        if (!snapshot.empty) {
          const items = snapshot.docs.map(doc => doc.data());
          // Maintain sorted timeline key sequence
          items.sort((a, b) => a.id.localeCompare(b.id));
          setJourneyItems(items);
          localStorage.setItem('portfolio_journey', JSON.stringify(items));
        } else {
          setJourneyItems(INITIAL_JOURNEY_ITEMS);
          localStorage.setItem('portfolio_journey', JSON.stringify(INITIAL_JOURNEY_ITEMS));
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, "journey");
      }
    );

    // 5. Mindsets Checklist Sync
    const stopMindsets = onSnapshot(
      collection(db, "mindsets"),
      (snapshot) => {
        if (!snapshot.empty) {
          const items = snapshot.docs.map(doc => doc.data());
          items.sort((a, b) => a.id.localeCompare(b.id));
          setMindsets(items);
          localStorage.setItem('portfolio_mindsets', JSON.stringify(items));
        } else {
          setMindsets(INITIAL_MINDSETS);
          localStorage.setItem('portfolio_mindsets', JSON.stringify(INITIAL_MINDSETS));
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, "mindsets");
      }
    );

    // 6. Certificates Inventory Sync
    const stopCerts = onSnapshot(
      collection(db, "certificates"),
      (snapshot) => {
        if (!snapshot.empty) {
          const items = snapshot.docs.map(doc => doc.data());
          items.sort((a, b) => a.id.localeCompare(b.id));
          setCertificates(items);
          localStorage.setItem('portfolio_certs', JSON.stringify(items));
        } else {
          setCertificates(INITIAL_CERTIFICATES);
          localStorage.setItem('portfolio_certs', JSON.stringify(INITIAL_CERTIFICATES));
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, "certificates");
      }
    );

    return () => {
      stopTerminal();
      stopPersonal();
      stopTech();
      stopJourney();
      stopMindsets();
      stopCerts();
    };
  }, []);

  // Track active section editor overlay
  const [editingSection, setEditingSection] = useState<string | null>(null);

  // States for in-progress edits
  const [editTerminal, setEditTerminal] = useState(terminalInfo);
  const [editPersonal, setEditPersonal] = useState(personalInfo);
  const [editJourney, setEditJourney] = useState<any[]>([]);
  const [newJourneyItem, setNewJourneyItem] = useState({
    year: '',
    project: '',
    title: '',
    tagsString: '',
    description: '',
    color: 'primary-container'
  });
  const [editTechStack, setEditTechStack] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');

  const [editMindsets, setEditMindsets] = useState<any[]>([]);
  const [newMindsetText, setNewMindsetText] = useState('');

  const [editCerts, setEditCerts] = useState<any[]>([]);
  const [newCertItem, setNewCertItem] = useState({
    title: '',
    level: '',
    iconType: 'award'
  });

  // Handle section edit toggle initiation
  const startEditing = (section: string) => {
    setEditingSection(section);
    if (section === 'terminal') setEditTerminal({ ...terminalInfo });
    else if (section === 'intro') setEditPersonal({ ...personalInfo });
    else if (section === 'journey') {
      setEditJourney(journeyItems.map((item: any) => ({ ...item })));
      setNewJourneyItem({
        year: '',
        project: '',
        title: '',
        tagsString: '',
        description: '',
        color: 'primary-container'
      });
    } else if (section === 'tech') {
      setEditTechStack([...techStack]);
    } else if (section === 'mindset') {
      setEditMindsets(mindsets.map((item: any) => ({ ...item })));
      setNewMindsetText('');
    } else if (section === 'certs') {
      setEditCerts(certificates.map((item: any) => ({ ...item })));
      setNewCertItem({ title: '', level: '', iconType: 'award' });
    }
  };

  // Restores website to top-tier aesthetic state inside Firestore database
  const resetToDefaults = async () => {
    if (window.confirm('기본 완성형 포트폴리오 상태로 되돌리시겠습니까? 작성한 모든 수정 내역이 초기화됩니다.')) {
      if (isAdmin) {
        try {
          const batch = writeBatch(db);
          
          batch.set(doc(db, "portfolio_config", "terminal"), INITIAL_TERMINAL_INFO);
          batch.set(doc(db, "portfolio_config", "personal"), INITIAL_PERSONAL_INFO);
          batch.set(doc(db, "portfolio_config", "tech"), { skills: INITIAL_TECH_STACK });
          
          // Clear current journeys
          const journeySnapshot = await getDocs(collection(db, "journey"));
          journeySnapshot.forEach(docSnap => batch.delete(docSnap.ref));
          for (const item of INITIAL_JOURNEY_ITEMS) {
            batch.set(doc(db, "journey", item.id), item);
          }
          
          // Clear current mindsets
          const mindsetSnapshot = await getDocs(collection(db, "mindsets"));
          mindsetSnapshot.forEach(docSnap => batch.delete(docSnap.ref));
          for (const item of INITIAL_MINDSETS) {
            batch.set(doc(db, "mindsets", item.id), item);
          }
          
          // Clear current certificates
          const certSnapshot = await getDocs(collection(db, "certificates"));
          certSnapshot.forEach(docSnap => batch.delete(docSnap.ref));
          for (const item of INITIAL_CERTIFICATES) {
            batch.set(doc(db, "certificates", item.id), item);
          }
          
          await batch.commit();
          alert('Firebase 실시간 데이터베이스가 기본값으로 성공적으로 초기화되었습니다.');
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, "reset_defaults");
        }
      } else {
        // Local preview fallback
        setTerminalInfo(INITIAL_TERMINAL_INFO);
        setPersonalInfo(INITIAL_PERSONAL_INFO);
        setJourneyItems(INITIAL_JOURNEY_ITEMS);
        setTechStack(INITIAL_TECH_STACK);
        setMindsets(INITIAL_MINDSETS);
        setCertificates(INITIAL_CERTIFICATES);

        localStorage.setItem('portfolio_terminal', JSON.stringify(INITIAL_TERMINAL_INFO));
        localStorage.setItem('portfolio_personal', JSON.stringify(INITIAL_PERSONAL_INFO));
        localStorage.setItem('portfolio_journey', JSON.stringify(INITIAL_JOURNEY_ITEMS));
        localStorage.setItem('portfolio_tech', JSON.stringify(INITIAL_TECH_STACK));
        localStorage.setItem('portfolio_mindsets', JSON.stringify(INITIAL_MINDSETS));
        localStorage.setItem('portfolio_certs', JSON.stringify(INITIAL_CERTIFICATES));
      }
      setEditingSection(null);
    }
  };

  // Saving handlers directed to Firestore with Local fallbacks
  const saveTerminal = async () => {
    if (isAdmin) {
      try {
        await setDoc(doc(db, "portfolio_config", "terminal"), editTerminal);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "portfolio_config/terminal");
      }
    } else {
      setTerminalInfo(editTerminal);
      localStorage.setItem('portfolio_terminal', JSON.stringify(editTerminal));
    }
    setEditingSection(null);
  };

  const saveIntro = async () => {
    if (isAdmin) {
      try {
        await setDoc(doc(db, "portfolio_config", "personal"), editPersonal);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "portfolio_config/personal");
      }
    } else {
      setPersonalInfo(editPersonal);
      localStorage.setItem('portfolio_personal', JSON.stringify(editPersonal));
    }
    setEditingSection(null);
  };

  const addJourneyItem = () => {
    if (!newJourneyItem.title || !newJourneyItem.year) {
      alert('연도와 프로젝트 제목은 필수입니다.');
      return;
    }
    const tags = newJourneyItem.tagsString
      ? newJourneyItem.tagsString.split(',').map(t => t.trim().toUpperCase()).filter(t => t.length > 0)
      : [];
    const item = {
      id: `journey-${Date.now()}`,
      year: newJourneyItem.year,
      project: newJourneyItem.project || 'Project',
      title: newJourneyItem.title,
      tags,
      description: newJourneyItem.description,
      color: newJourneyItem.color
    };
    setEditJourney([...editJourney, item]);
    setNewJourneyItem({
      year: '',
      project: '',
      title: '',
      tagsString: '',
      description: '',
      color: 'primary-container'
    });
  };

  const deleteJourneyItem = (id: string) => {
    setEditJourney(editJourney.filter(j => j.id !== id));
  };

  const saveJourney = async () => {
    if (isAdmin) {
      try {
        const batch = writeBatch(db);
        
        // 1. Set current active items
        for (const item of editJourney) {
          batch.set(doc(db, "journey", item.id), item);
        }
        
        // 2. Clear out deleted items
        const currentIds = editJourney.map(item => item.id);
        const querySnapshot = await getDocs(collection(db, "journey"));
        querySnapshot.forEach((docSnap) => {
          if (!currentIds.includes(docSnap.id)) {
            batch.delete(docSnap.ref);
          }
        });
        
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "journey");
      }
    } else {
      setJourneyItems(editJourney);
      localStorage.setItem('portfolio_journey', JSON.stringify(editJourney));
    }
    setEditingSection(null);
  };

  const addSkill = () => {
    const trimmed = newSkill.trim();
    if (trimmed && !editTechStack.includes(trimmed)) {
      setEditTechStack([...editTechStack, trimmed]);
      setNewSkill('');
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setEditTechStack(editTechStack.filter(s => s !== skillToRemove));
  };

  const saveTechStack = async () => {
    if (isAdmin) {
      try {
        await setDoc(doc(db, "portfolio_config", "tech"), { skills: editTechStack });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "portfolio_config/tech");
      }
    } else {
      setTechStack(editTechStack);
      localStorage.setItem('portfolio_tech', JSON.stringify(editTechStack));
    }
    setEditingSection(null);
  };

  const addMindset = () => {
    const trimmed = newMindsetText.trim();
    if (trimmed) {
      const newItem = {
        id: `mindset-${Date.now()}`,
        text: trimmed,
        checked: true
      };
      setEditMindsets([...editMindsets, newItem]);
      setNewMindsetText('');
    }
  };

  const removeMindset = (id: string) => {
    setEditMindsets(editMindsets.filter(m => m.id !== id));
  };

  const toggleMindsetCheck = (id: string) => {
    setEditMindsets(editMindsets.map(m => m.id === id ? { ...m, checked: !m.checked } : m));
  };

  const saveMindset = async () => {
    if (isAdmin) {
      try {
        const batch = writeBatch(db);
        
        for (const item of editMindsets) {
          batch.set(doc(db, "mindsets", item.id), item);
        }
        
        const currentIds = editMindsets.map(m => m.id);
        const querySnapshot = await getDocs(collection(db, "mindsets"));
        querySnapshot.forEach((docSnap) => {
          if (!currentIds.includes(docSnap.id)) {
            batch.delete(docSnap.ref);
          }
        });
        
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "mindsets");
      }
    } else {
      setMindsets(editMindsets);
      localStorage.setItem('portfolio_mindsets', JSON.stringify(editMindsets));
    }
    setEditingSection(null);
  };

  const addCert = () => {
    if (!newCertItem.title || !newCertItem.level) {
      alert('인증서 이름 및 세부 정보를 입력해 주세요.');
      return;
    }
    const item = {
      id: `cert-${Date.now()}`,
      title: newCertItem.title,
      level: newCertItem.level,
      iconType: newCertItem.iconType
    };
    setEditCerts([...editCerts, item]);
    setNewCertItem({ title: '', level: '', iconType: 'award' });
  };

  const deleteCert = (id: string) => {
    setEditCerts(editCerts.filter(c => c.id !== id));
  };

  const saveCerts = async () => {
    if (isAdmin) {
      try {
        const batch = writeBatch(db);
        
        for (const item of editCerts) {
          batch.set(doc(db, "certificates", item.id), item);
        }
        
        const currentIds = editCerts.map(c => c.id);
        const querySnapshot = await getDocs(collection(db, "certificates"));
        querySnapshot.forEach((docSnap) => {
          if (!currentIds.includes(docSnap.id)) {
            batch.delete(docSnap.ref);
          }
        });
        
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "certificates");
      }
    } else {
      setCertificates(editCerts);
      localStorage.setItem('portfolio_certs', JSON.stringify(editCerts));
    }
    setEditingSection(null);
  };


  return (
    <div 
      className="min-h-screen bg-background text-on-background font-sans selection:bg-primary-container selection:text-on-primary-container pb-24 relative overflow-hidden"
      onMouseMove={handleMouseMove}
    >
      {/* Background Mouse Glow */}
      <motion.div
        className="pointer-events-none absolute -inset-px z-0 opacity-20 transition-opacity duration-300"
        style={{
          background: useMotionTemplate`
            radial-gradient(
              1000px circle at ${smoothX}px ${smoothY}px,
              rgba(0, 240, 255, 0.15),
              transparent 80%
            )
          `,
        }}
      />

      {/* Sleek Passcode Login Modal */}
      <AnimatePresence>
        {showLoginModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface-container border border-outline-variant rounded-xl p-6 w-full max-w-sm shadow-[0_0_24px_rgba(0,0,0,0.5)] space-y-4"
            >
              <div className="flex items-center justify-between border-b border-outline-variant/20 pb-2">
                <h3 className="text-sm font-bold font-mono text-primary flex items-center gap-1.5 uppercase">
                  <Shield size={16} /> Admin Passcode Access
                </h3>
                <button
                  onClick={() => {
                    setShowLoginModal(false);
                    setLoginError("");
                    setLoginPassword("");
                  }}
                  className="text-on-surface-variant hover:text-on-surface p-1 rounded"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleEmailLogin} className="space-y-4 font-mono">
                <div className="space-y-1.5">
                  <label className="text-[11px] text-on-surface-variant uppercase font-bold">비밀번호 (Passcode)</label>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="비밀번호 입력..."
                    className="w-full text-xs p-2.5 bg-background border border-outline-variant/30 rounded focus:border-primary focus:outline-none"
                    autoFocus
                  />
                  {loginError && (
                    <p className="text-[11px] text-[#FF5F56] font-semibold">{loginError}</p>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowLoginModal(false);
                      setLoginError("");
                      setLoginPassword("");
                    }}
                    className="text-[11px] text-on-surface-variant px-3 py-1.5 rounded bg-surface-container-high hover:bg-surface-container-highest"
                  >
                    취소 (Cancel)
                  </button>
                  <button
                    type="submit"
                    className="text-[11px] bg-primary text-on-primary font-bold px-4 py-1.5 rounded hover:bg-opacity-95"
                  >
                    로그인 (Login)
                  </button>
                </div>
              </form>

              <div className="text-[9px] text-on-surface-variant font-mono bg-surface-container-low p-2 rounded leading-normal">
                🤖 <strong>관리자 안내:</strong> 첫 사용 시 설정한 임의의 비밀번호가 향후 로그인 비밀번호로 자동 지정됩니다.
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Passcode Update Modal */}
      <AnimatePresence>
        {showPasscodeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface-container border border-outline-variant rounded-xl p-6 w-full max-w-sm shadow-[0_0_24px_rgba(0,0,0,0.5)] space-y-4"
            >
              <div className="flex items-center justify-between border-b border-outline-variant/20 pb-2">
                <h3 className="text-sm font-bold font-mono text-primary flex items-center gap-1.5 uppercase">
                  <Key size={16} /> 비밀번호 변경 (Change Passcode)
                </h3>
                <button
                  onClick={() => {
                    setShowPasscodeModal(false);
                    setPasscodeError("");
                    setPasscodeSuccess("");
                    setNewPasscode("");
                    setConfirmPasscode("");
                  }}
                  className="text-on-surface-variant hover:text-on-surface p-1 rounded"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handlePasscodeChange} className="space-y-4 font-mono">
                <div className="space-y-1.5">
                  <label className="text-[11px] text-on-surface-variant uppercase font-bold">새 비밀번호 (New Passcode)</label>
                  <input
                    type="password"
                    value={newPasscode}
                    onChange={(e) => setNewPasscode(e.target.value)}
                    placeholder="새 비밀번호 입력..."
                    className="w-full text-xs p-2.5 bg-background border border-outline-variant/30 rounded focus:border-primary focus:outline-none"
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] text-on-surface-variant uppercase font-bold">비밀번호 확인 (Confirm Passcode)</label>
                  <input
                    type="password"
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="비밀번호 확인..."
                    className="w-full text-xs p-2.5 bg-background border border-outline-variant/30 rounded focus:border-primary focus:outline-none"
                  />
                  {passcodeError && (
                    <p className="text-[11px] text-[#FF5F56] font-semibold">{passcodeError}</p>
                  )}
                  {passcodeSuccess && (
                    <p className="text-[11px] text-[#27C93F] font-semibold">{passcodeSuccess}</p>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasscodeModal(false);
                      setPasscodeError("");
                      setPasscodeSuccess("");
                      setNewPasscode("");
                      setConfirmPasscode("");
                    }}
                    className="text-[11px] text-on-surface-variant px-3 py-1.5 rounded bg-surface-container-high hover:bg-surface-container-highest"
                  >
                    취소 (Cancel)
                  </button>
                  <button
                    type="submit"
                    className="text-[11px] bg-primary text-on-primary font-bold px-4 py-1.5 rounded hover:bg-opacity-95"
                  >
                    수정 완료 (Update)
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Unified Top Header & Navigation */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-outline-variant">
        <div className="max-w-6xl mx-auto">
          {/* Main Header Row */}
          <div className="flex items-center p-4 justify-between">
            <div className="flex items-center">
              <div className="text-primary-container flex size-10 shrink-0 items-center justify-center">
                <Terminal size={24} />
              </div>
              <h2 className="text-on-surface text-xl font-bold ml-2 text-glow tracking-tight hidden sm:block">Robo Portfolio.</h2>
              <h2 className="text-on-surface text-xl font-bold ml-2 text-glow tracking-tight sm:hidden">Robo.</h2>
            </div>
            
            {/* Top Navigation - Extra compact on mobile, flexible on desktop */}
            <nav className="flex items-center gap-1 sm:gap-4 ml-auto sm:ml-6 overflow-x-auto no-scrollbar">
              <NavAnchor href="#journey-section" icon={<Route size={16} />} label="Journey" shortLabel="Jour." />
              <NavAnchor href="#tech-stack" icon={<Cpu size={16} />} label="Stack" shortLabel="Stack" />
              <NavAnchor href="#mindset-section" icon={<Zap size={16} />} label="Mindset" shortLabel="Mind" />
              <NavAnchor href="#achievements-section" icon={<Award size={16} />} label="Certificates" shortLabel="Cert" />
            </nav>

            {/* Admin Right Side Controls */}
            <div className="flex items-center gap-2 justify-end ml-2 sm:ml-4 shrink-0">
              {/* Admin Mode Toggle Switch */}
              <button 
                onClick={() => {
                  if (isAdmin) {
                    handleLogout();
                    setEditingSection(null);
                  } else {
                    setShowLoginModal(true);
                  }
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono transition-all ${
                  isAdmin 
                    ? 'bg-secondary-container/20 text-secondary border-secondary/40 shadow-[0_0_8px_rgba(111,0,190,0.3)]'
                    : 'bg-surface-container text-on-surface-variant border-outline-variant/30 hover:text-on-surface hover:border-outline-variant'
                }`}
                title={isAdmin ? "관리자 권한 끄기" : "관리자 권한 켜기"}
              >
                <Shield size={14} className={isAdmin ? "text-secondary" : "text-on-surface-variant"} />
                <span className="hidden xs:inline">{isAdmin ? 'ADMIN ON' : 'ADMIN OFF'}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Admin Global Actions Toast / Sub-menu */}
      <AnimatePresence>
        {isAdmin && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-surface-container/90 border-b border-secondary/20 z-40 relative px-4 py-2 text-xs font-mono text-center flex flex-wrap gap-4 items-center justify-center"
          >
            <span className="flex items-center gap-1.5 text-secondary font-bold">
              <ShieldAlert size={14} />
              관리자 모드 활성 상태
            </span>
            {isAdmin ? (
              <span className="text-[#27C93F] font-bold">● Firebase Cloud 실시간 동기화 상태 (수정사항이 즉시 반영됩니다)</span>
            ) : (
              <span className="text-on-surface-variant">샌드박스 로컬 모드 (서버에 실시간 동기화하려면 <strong>관리자 비밀번호</strong>로 로그인해 주세요.)</span>
            )}
            <div className="flex gap-2">
              <button 
                onClick={resetToDefaults}
                className="flex items-center gap-1 bg-surface-container-high hover:bg-surface-container-highest px-3 py-1 rounded-md text-primary text-[11px] border border-primary/20 transition-all font-semibold"
              >
                <RefreshCw size={11} />
                데이터베이스 초기화 (Reset)
              </button>
              <button 
                onClick={() => setShowPasscodeModal(true)}
                className="flex items-center gap-1 bg-surface-container-high hover:bg-surface-container-highest px-3 py-1 rounded-md text-[#27C93F] text-[11px] border border-[#27C93F]/20 transition-all font-semibold"
              >
                <Key size={11} />
                비밀번호 변경 (Change PW)
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-6xl mx-auto px-5 pt-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:items-start">
          
          {/* Left Column: Hero, Intro & Journey */}
          <div className="lg:col-span-7 space-y-12">
            
            {/* Terminal Hero Section */}
            <motion.section 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              id="hero-terminal"
              className="relative"
            >
              {isAdmin && (
                <button 
                  onClick={() => startEditing('terminal')}
                  className="absolute z-20 top-2 right-2 flex items-center gap-1 bg-secondary-container/90 hover:bg-secondary-container text-white px-2.5 py-1.5 rounded-lg border border-secondary shadow-lg transition-transform hover:scale-105 font-mono text-xs"
                >
                  <Edit2 size={12} />
                  터미널 수정
                </button>
              )}

              {/* Terminal Edit Mode Overlay Panel */}
              <AnimatePresence>
                {editingSection === 'terminal' && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="absolute inset-0 z-30 bg-surface-container-lowest/95 backdrop-blur-md rounded-xl p-6 border border-secondary-container/50 overflow-y-auto"
                  >
                    <div className="flex justify-between items-center mb-4">
                      <div className="flex items-center gap-2">
                        <Terminal size={18} className="text-secondary" />
                        <h4 className="font-mono text-sm font-bold text-on-surface">system_info.sh 변수 수정</h4>
                      </div>
                      <button onClick={() => setEditingSection(null)} className="text-on-surface-variant hover:text-on-surface">
                        <X size={18} />
                      </button>
                    </div>
                    <div className="space-y-3 font-mono text-xs">
                      <div>
                        <label className="block text-secondary mb-1">role =</label>
                        <input 
                          type="text" 
                          value={editTerminal.role} 
                          onChange={e => setEditTerminal({ ...editTerminal, role: e.target.value })}
                          className="w-full bg-surface-container border border-outline-variant/30 rounded px-2.5 py-1.5 text-on-surface focus:outline-none focus:border-primary-container"
                        />
                      </div>
                      <div>
                        <label className="block text-secondary mb-1">level =</label>
                        <input 
                          type="text" 
                          value={editTerminal.level} 
                          onChange={e => setEditTerminal({ ...editTerminal, level: e.target.value })}
                          className="w-full bg-surface-container border border-outline-variant/30 rounded px-2.5 py-1.5 text-on-surface focus:outline-none focus:border-primary-container"
                        />
                      </div>
                      <div>
                        <label className="block text-secondary mb-1">mission =</label>
                        <input 
                          type="text" 
                          value={editTerminal.mission} 
                          onChange={e => setEditTerminal({ ...editTerminal, mission: e.target.value })}
                          className="w-full bg-surface-container border border-outline-variant/30 rounded px-2.5 py-1.5 text-on-surface focus:outline-none focus:border-primary-container"
                        />
                      </div>
                      <div>
                        <label className="block text-secondary mb-1">skills (JSON배열) =</label>
                        <input 
                          type="text" 
                          value={editTerminal.skills} 
                          onChange={e => setEditTerminal({ ...editTerminal, skills: e.target.value })}
                          className="w-full bg-surface-container border border-outline-variant/30 rounded px-2.5 py-1.5 text-on-surface focus:outline-none focus:border-primary-container"
                        />
                      </div>
                      <div>
                        <label className="block text-secondary mb-1">status =</label>
                        <input 
                          type="text" 
                          value={editTerminal.status} 
                          onChange={e => setEditTerminal({ ...editTerminal, status: e.target.value })}
                          className="w-full bg-surface-container border border-outline-variant/30 rounded px-2.5 py-1.5 text-on-surface focus:outline-none focus:border-primary-container"
                        />
                      </div>
                      <div className="flex gap-2 pt-2">
                        <button 
                          onClick={saveTerminal}
                          className="flex items-center gap-1.5 bg-primary-container text-on-primary-container px-3.5 py-1.5 rounded font-bold text-xs hover:opacity-90 ml-auto"
                        >
                          <Check size={14} />
                          변수 변경 적용
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <SpotlightCard className="neon-glow">
                <div className="h-8 bg-surface-container-highest flex items-center px-4 gap-2">
                  <div className="size-3 rounded-full bg-[#FF5F56]"></div>
                  <div className="size-3 rounded-full bg-[#FFBD2E]"></div>
                  <div className="size-3 rounded-full bg-[#27C93F]"></div>
                  <div className="ml-auto flex items-center gap-1">
                    <Settings size={14} className="text-outline animate-spin-slow" />
                    <p className="font-mono text-[10px] text-outline-variant uppercase">system_info.sh</p>
                  </div>
                </div>
                <div className="p-6 bg-surface-container-lowest font-mono relative z-10 transition-all duration-500">
                  <pre className="text-primary-container leading-relaxed text-[13px] md:text-[14px] whitespace-pre-wrap">
                    <span className="text-secondary">role</span> = <span className="text-tertiary">"{terminalInfo.role}"</span>{"\n"}
                    <span className="text-secondary">level</span> = <span className="text-tertiary">"{terminalInfo.level}"</span>{"\n"}
                    <span className="text-secondary">mission</span> = <span className="text-tertiary">"{terminalInfo.mission}"</span>{"\n"}
                    <span className="text-secondary">skills</span> = <span className="text-tertiary">{terminalInfo.skills}</span>{"\n"}
                    <span className="text-secondary">status</span> = <span className="text-primary-container">"{terminalInfo.status}"</span>
                  </pre>
                </div>
              </SpotlightCard>
            </motion.section>

            {/* Intro Section */}
            <section className="space-y-6 relative" id="intro-section">
              {isAdmin && (
                <button 
                  onClick={() => startEditing('intro')}
                  className="absolute z-20 top-0 right-0 flex items-center gap-1 bg-secondary-container/90 hover:bg-secondary-container text-white px-2.5 py-1.5 rounded-lg border border-secondary shadow-lg transition-transform hover:scale-105 font-mono text-xs"
                >
                  <Edit2 size={12} />
                  소개글 수정
                </button>
              )}

              {/* Intro Edit Mode Overlay Panel */}
              <AnimatePresence>
                {editingSection === 'intro' && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="absolute inset-0 z-30 bg-surface-container-lowest/95 backdrop-blur-md rounded-xl p-6 border border-secondary-container/50 overflow-y-auto"
                  >
                    <div className="flex justify-between items-center mb-4">
                      <div className="flex items-center gap-2">
                        <UserCircle size={18} className="text-secondary" />
                        <h4 className="font-mono text-sm font-bold text-on-surface">프로필 대표 소개 내용 수정</h4>
                      </div>
                      <button onClick={() => setEditingSection(null)} className="text-on-surface-variant hover:text-on-surface">
                        <X size={18} />
                      </button>
                    </div>
                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="block text-on-surface-variant mb-1 font-mono">가장 상단 뱃지 텍스트</label>
                        <input 
                          type="text" 
                          value={editPersonal.learningStatus} 
                          onChange={e => setEditPersonal({ ...editPersonal, learningStatus: e.target.value })}
                          className="w-full bg-surface-container border border-outline-variant/30 rounded px-2.5 py-1.5 text-on-surface focus:outline-none focus:border-primary-container"
                        />
                      </div>
                      <div>
                        <label className="block text-on-surface-variant mb-1 font-mono">이름(Kim Robot)</label>
                        <input 
                          type="text" 
                          value={editPersonal.name} 
                          onChange={e => setEditPersonal({ ...editPersonal, name: e.target.value })}
                          className="w-full bg-surface-container border border-outline-variant/30 rounded px-2.5 py-1.5 text-on-surface focus:outline-none focus:border-primary-container"
                        />
                      </div>
                      <div>
                        <label className="block text-on-surface-variant mb-1 font-mono">서브 타이틀(Creative Robot Builder)</label>
                        <input 
                          type="text" 
                          value={editPersonal.title} 
                          onChange={e => setEditPersonal({ ...editPersonal, title: e.target.value })}
                          className="w-full bg-surface-container border border-outline-variant/30 rounded px-2.5 py-1.5 text-on-surface focus:outline-none focus:border-primary-container"
                        />
                      </div>
                      <div>
                        <label className="block text-on-surface-variant mb-1 font-mono">자기소개 본문 요약</label>
                        <textarea 
                          rows={4}
                          value={editPersonal.bio} 
                          onChange={e => setEditPersonal({ ...editPersonal, bio: e.target.value })}
                          className="w-full bg-surface-container border border-outline-variant/30 rounded px-2.5 py-1.5 text-on-surface focus:outline-none focus:border-primary-container font-sans text-xs leading-relaxed"
                        />
                      </div>
                      <div className="flex gap-2 pt-2">
                        <button 
                          onClick={saveIntro}
                          className="flex items-center gap-1.5 bg-primary-container text-on-primary-container px-3.5 py-1.5 rounded font-bold text-xs hover:opacity-90 ml-auto font-mono"
                        >
                          <Check size={14} />
                          기록내용 저장
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex items-center gap-2 bg-surface-container w-fit px-3 py-1 rounded-full border border-outline-variant">
                <div className="size-2 bg-[#27C93F] rounded-full animate-pulse shadow-[0_0_8px_#27C93F]"></div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant font-mono">{personalInfo.learningStatus}</span>
              </div>
              <div className="space-y-2">
                <h1 className="text-5xl md:text-6xl font-bold text-primary-container tracking-tighter">{personalInfo.name}</h1>
                <p className="text-2xl md:text-3xl font-medium text-secondary">{personalInfo.title}</p>
              </div>
              <p className="text-on-surface-variant text-lg leading-relaxed max-w-2xl">
                {personalInfo.bio}
              </p>
            </section>

            {/* Journey Section */}
            <section className="space-y-8 scroll-mt-24 relative" id="journey-section">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold flex items-center gap-3">
                  <Route className="text-primary" size={28} />
                  Engineering Journey
                </h3>
                {isAdmin && (
                  <button 
                    onClick={() => startEditing('journey')}
                    className="flex items-center gap-1 bg-secondary-container/90 hover:bg-secondary-container text-white px-2.5 py-1.5 rounded-lg border border-secondary shadow-lg transition-transform hover:scale-105 font-mono text-xs"
                  >
                    <Edit2 size={12} />
                    히스토리 관리
                  </button>
                )}
              </div>

              {/* Journey Edit Panel Overlay */}
              <AnimatePresence>
                {editingSection === 'journey' && (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="absolute -inset-x-2 sm:inset-x-0 -top-4 -bottom-4 z-30 bg-surface-container-lowest/98 backdrop-blur-md rounded-xl p-5 border border-secondary/30 overflow-y-auto shadow-2xl space-y-4"
                  >
                    <div className="flex justify-between items-center pb-2 border-b border-outline-variant/30">
                      <div className="flex items-center gap-2">
                        <Route size={18} className="text-secondary" />
                        <h4 className="font-mono text-sm font-bold text-on-surface">엔지니어링 여정 수정 및 등록</h4>
                      </div>
                      <button onClick={() => setEditingSection(null)} className="text-on-surface-variant hover:text-on-surface">
                        <X size={18} />
                      </button>
                    </div>

                    {/* Form to insert a new project journey card */}
                    <div className="p-4 rounded-xl bg-surface-container border border-outline-variant/30 space-y-3">
                      <p className="font-mono text-xs font-bold text-primary-container flex items-center gap-1">
                        <Plus size={14} /> 새 저널 항목 추가하기
                      </p>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <label className="text-[10px] text-on-surface-variant">연도 (예: 2024)</label>
                          <input 
                            type="text" 
                            placeholder="2024"
                            value={newJourneyItem.year}
                            onChange={e => setNewJourneyItem({ ...newJourneyItem, year: e.target.value })}
                            className="w-full bg-surface-container-low border border-outline-variant/30 rounded px-2.5 py-1 text-on-surface focus:outline-none focus:border-primary-container"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-on-surface-variant">코드/분류 (예: Project A-01)</label>
                          <input 
                            type="text" 
                            placeholder="Project A-01"
                            value={newJourneyItem.project}
                            onChange={e => setNewJourneyItem({ ...newJourneyItem, project: e.target.value })}
                            className="w-full bg-surface-container-low border border-outline-variant/30 rounded px-2.5 py-1 text-on-surface focus:outline-none focus:border-primary-container"
                          />
                        </div>
                      </div>
                      <div className="text-xs">
                        <label className="text-[10px] text-on-surface-variant">활동/대회 제목</label>
                        <input 
                          type="text" 
                          placeholder="로봇 라인트레이서 제작 프로젝트"
                          value={newJourneyItem.title}
                          onChange={e => setNewJourneyItem({ ...newJourneyItem, title: e.target.value })}
                          className="w-full bg-surface-container-low border border-outline-variant/30 rounded px-2.5 py-1 text-on-surface focus:outline-none focus:border-primary-container"
                        />
                      </div>
                      <div className="text-xs">
                        <label className="text-[10px] text-on-surface-variant">기술 태그 (쉼표로 구분)</label>
                        <input 
                          type="text" 
                          placeholder="SPIKE PRIME, PID CONTROL, SENSOR"
                          value={newJourneyItem.tagsString}
                          onChange={e => setNewJourneyItem({ ...newJourneyItem, tagsString: e.target.value })}
                          className="w-full bg-surface-container-low border border-outline-variant/30 rounded px-2.5 py-1 text-on-surface focus:outline-none focus:border-primary-container"
                        />
                      </div>
                      <div className="text-xs">
                        <label className="text-[10px] text-on-surface-variant">기술적 달성 내역 및 설명</label>
                        <textarea 
                          placeholder="PID 전용 알고리즘을 소스에 주입하여, 고속 회전 구간에서도 이탈없이 복귀 가능하도록 설정"
                          rows={2}
                          value={newJourneyItem.description}
                          onChange={e => setNewJourneyItem({ ...newJourneyItem, description: e.target.value })}
                          className="w-full bg-surface-container-low border border-outline-variant/30 rounded px-2.5 py-1.5 text-on-surface focus:outline-none focus:border-primary-container"
                        />
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <div className="flex gap-2 items-center">
                          <label className="text-[10px] text-on-surface-variant">색상:</label>
                          <select 
                            value={newJourneyItem.color} 
                            onChange={e => setNewJourneyItem({ ...newJourneyItem, color: e.target.value })}
                            className="bg-surface-container-low border border-outline-variant/30 rounded px-1.5 py-1 text-on-surface text-[11px] focus:outline-none"
                          >
                            <option value="secondary">바이올렛 (Secondary)</option>
                            <option value="primary-container">사얀 (Cyan Container)</option>
                          </select>
                        </div>
                        <button 
                          onClick={addJourneyItem}
                          className="bg-secondary text-on-secondary-fixed font-bold font-mono px-3 py-1.5 rounded hover:bg-opacity-90 flex items-center gap-1"
                        >
                          <Plus size={14} /> 추가하기
                        </button>
                      </div>
                    </div>

                    {/* Exiting layout lists with delete capability */}
                    <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                      <p className="font-mono text-[10px] uppercase text-on-surface-variant font-bold">등록되어 있는 내역 목록 ({editJourney.length})</p>
                      {editJourney.map((j, idx) => (
                        <div key={j.id} className="flex gap-2 p-2.5 rounded-lg bg-surface-container-low border border-outline-variant/10 items-center justify-between text-xs">
                          <div className="truncate pr-4">
                            <span className="font-bold text-primary mr-1.5 font-mono">[{j.year}]</span>
                            <span className="text-on-surface font-semibold">{j.title}</span>
                          </div>
                          <button 
                            onClick={() => deleteJourneyItem(j.id)}
                            className="text-[#FF5F56] hover:bg-[#FF5F56]/15 p-1.5 rounded transition-colors"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex pt-2 gap-2 border-t border-outline-variant/20">
                      <button 
                        onClick={() => setEditingSection(null)}
                        className="font-mono text-xs text-on-surface-variant px-3 py-1.5 rounded bg-surface-container hover:bg-surface-container-high ml-auto"
                      >
                        취소
                      </button>
                      <button 
                        onClick={saveJourney}
                        className="font-mono text-xs flex items-center gap-1.5 bg-primary-container text-on-primary-container px-4 py-1.5 rounded font-bold hover:opacity-95"
                      >
                        <Save size={13} /> 변경 내역 최종 저장
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="relative pl-6 space-y-12">
                <div className="absolute left-[7px] top-2 bottom-2 w-[2px] timeline-gradient rounded-full opacity-50"></div>
                
                {journeyItems.length === 0 ? (
                  <p className="text-xs text-on-surface-variant font-mono">추가된 히스토리 데이터 항목이 존재하지 않습니다.</p>
                ) : (
                  journeyItems.map((item: any) => (
                    <TimelineCard 
                      key={item.id}
                      year={item.year}
                      project={item.project}
                      title={item.title}
                      tags={item.tags}
                      description={item.description}
                      icon={item.color === 'secondary' ? <Terminal size={18} /> : <Trophy size={18} />}
                      color={item.color}
                    />
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Right Column: Stack, Mindset & Achievements */}
          <div className="lg:col-span-5 space-y-12">
            
            {/* Technical Stack */}
            <section className="space-y-8 scroll-mt-24 relative" id="tech-stack">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold flex items-center gap-3">
                  <Cpu className="text-primary" size={28} />
                  Technical Stack
                </h3>
                {isAdmin && (
                  <button 
                    onClick={() => startEditing('tech')}
                    className="flex items-center gap-1 bg-secondary-container/90 hover:bg-secondary-container text-white px-2.5 py-1.5 rounded-lg border border-secondary shadow-lg transition-transform hover:scale-105 font-mono text-xs animate-pulse"
                  >
                    <Edit2 size={12} />
                    스택 편집
                  </button>
                )}
              </div>

              {/* Technical Stack Edit Mode */}
              <AnimatePresence>
                {editingSection === 'tech' && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="absolute inset-0 z-30 bg-surface-container-lowest/95 backdrop-blur-md rounded-xl p-5 border border-secondary-container/50 overflow-y-auto space-y-4 shadow-2xl"
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <Cpu size={18} className="text-secondary" />
                        <h4 className="font-mono text-sm font-bold text-on-surface">기술 스택 추가 및 삭제</h4>
                      </div>
                      <button onClick={() => setEditingSection(null)} className="text-on-surface-variant hover:text-on-surface">
                        <X size={18} />
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="새 스킬 태그 이름"
                        value={newSkill}
                        onChange={e => setNewSkill(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addSkill();
                          }
                        }}
                        className="flex-1 bg-surface-container border border-outline-variant/30 rounded px-2.5 py-1.5 text-xs text-on-surface focus:outline-none focus:border-primary-container font-mono"
                      />
                      <button 
                        onClick={addSkill}
                        className="bg-primary text-on-primary font-mono text-xs font-bold px-3 py-1.5 rounded hover:bg-opacity-95 flex items-center gap-1"
                      >
                        <Plus size={14} /> 추가
                      </button>
                    </div>

                    <div className="space-y-1">
                      <p className="font-mono text-[10px] text-on-surface-variant font-bold uppercase">삭제하려면 스펙을 클릭하세요</p>
                      <div className="flex flex-wrap gap-1.5 max-h-[160px] overflow-y-auto pr-1">
                        {editTechStack.map(skill => (
                          <button 
                            key={skill}
                            onClick={() => removeSkill(skill)}
                            className="px-2 py-1 rounded bg-surface-container-high hover:bg-[#FF5F56]/15 hover:text-[#FF5F56] border border-outline-variant/20 transition-all font-mono text-[11px] flex items-center gap-1 shrink-0"
                            title="삭제"
                          >
                            <span>{skill}</span>
                            <X size={10} />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-outline-variant/20 pt-2 font-mono">
                      <button 
                        onClick={() => setEditingSection(null)}
                        className="text-xs text-on-surface-variant px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high"
                      >
                        취소
                      </button>
                      <button 
                        onClick={saveTechStack}
                        className="text-xs bg-primary-container text-on-primary-container px-3.5 py-1 rounded font-bold flex items-center gap-1"
                      >
                        <Check size={14} /> 일괄 저장
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-wrap gap-3">
                {techStack.length === 0 ? (
                  <p className="text-xs text-on-surface-variant font-mono">기술 목록이 존재하지 않습니다. 스택을 추가해 보세요.</p>
                ) : (
                  techStack.map((skill, i) => (
                    <span 
                      key={skill}
                      className={`px-5 py-2.5 rounded-xl bg-surface-container-low border border-primary/10 text-primary font-mono text-[13px] transition-all hover:bg-surface-container hover:border-primary/40 hover:scale-105 cursor-default ${i === 0 ? 'neon-glow border-primary/30' : ''}`}
                    >
                      {skill}
                    </span>
                  ))
                )}
              </div>
            </section>

            {/* Core Mindset */}
            <section className="space-y-8 scroll-mt-24 relative" id="mindset-section">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold flex items-center gap-3">
                  <Zap className="text-primary" size={28} />
                  Core Mindset
                </h3>
                {isAdmin && (
                  <button 
                    onClick={() => startEditing('mindset')}
                    className="flex items-center gap-1 bg-secondary-container/90 hover:bg-secondary-container text-white px-2.5 py-1.5 rounded-lg border border-secondary shadow-lg transition-transform hover:scale-105 font-mono text-xs"
                  >
                    <Edit2 size={12} />
                    마인드셋 편집
                  </button>
                )}
              </div>

              {/* Mindset Edit Overlay */}
              <AnimatePresence>
                {editingSection === 'mindset' && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="absolute inset-0 z-30 bg-surface-container-lowest/95 backdrop-blur-md rounded-xl p-5 border border-secondary-container/50 overflow-y-auto space-y-4 shadow-2xl"
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <Zap size={18} className="text-secondary" />
                        <h4 className="font-mono text-sm font-bold text-on-surface">마인드셋 관리</h4>
                      </div>
                      <button onClick={() => setEditingSection(null)} className="text-on-surface-variant hover:text-on-surface">
                        <X size={18} />
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="새 핵심 마인드셋 입력"
                        value={newMindsetText}
                        onChange={e => setNewMindsetText(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addMindset();
                          }
                        }}
                        className="flex-1 bg-surface-container border border-outline-variant/30 rounded px-2.5 py-1.5 text-xs text-on-surface focus:outline-none focus:border-primary-container"
                      />
                      <button 
                        onClick={addMindset}
                        className="bg-primary text-on-primary font-mono text-xs font-bold px-3 py-1.5 rounded hover:bg-opacity-95 flex items-center gap-1"
                      >
                        <Plus size={14} /> 추가
                      </button>
                    </div>

                    <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                      {editMindsets.map(m => (
                        <div key={m.id} className="flex items-center justify-between p-2 rounded bg-surface-container-low border border-outline-variant/10 text-xs">
                          <button 
                            onClick={() => toggleMindsetCheck(m.id)}
                            className="flex items-center gap-2 text-on-surface-variant text-left hover:text-primary-container"
                          >
                            <CheckCircle2 className={`transition-all ${m.checked ? 'text-primary' : 'text-on-surface-variant opacity-30'}`} size={16} />
                            <span className={m.checked ? 'text-on-surface font-semibold' : 'opacity-60 line-through'}>{m.text}</span>
                          </button>
                          <button 
                            onClick={() => removeMindset(m.id)}
                            className="text-[#FF5F56] hover:bg-[#FF5F56]/15 p-1 rounded"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end gap-2 border-t border-outline-variant/20 pt-2 font-mono">
                      <button 
                        onClick={() => setEditingSection(null)}
                        className="text-xs text-on-surface-variant px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high"
                      >
                        취소
                      </button>
                      <button 
                        onClick={saveMindset}
                        className="text-xs bg-primary-container text-on-primary-container px-3.5 py-1 rounded font-bold flex items-center gap-1"
                      >
                        <Check size={14} /> 적용 저장
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {mindsets.length === 0 ? (
                  <p className="text-xs text-on-surface-variant font-mono col-span-2">생성된 마인드셋 항목이 없습니다.</p>
                ) : (
                  mindsets.map((mindset: any) => (
                    <div key={mindset.id} className="flex items-center gap-3 p-4 rounded-xl bg-surface-container-low border border-outline-variant/10 text-on-surface-variant text-base transition-all hover:text-primary-container hover:bg-surface-container-high group">
                      <CheckCircle2 className={`${mindset.checked ? 'text-primary-container opacity-100' : 'text-on-surface-variant opacity-30'} transition-opacity`} size={20} />
                      <span className={mindset.checked ? 'text-on-surface' : 'opacity-40'}>{mindset.text}</span>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Achievements Section */}
            <section className="space-y-8 pb-20 scroll-mt-24 relative" id="achievements-section">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold flex items-center gap-3">
                  <Award className="text-tertiary" size={28} />
                  Certifications & Badges
                </h3>
                {isAdmin && (
                  <button 
                    onClick={() => startEditing('certs')}
                    className="flex items-center gap-1 bg-secondary-container/90 hover:bg-secondary-container text-white px-2.5 py-1.5 rounded-lg border border-secondary shadow-lg transition-transform hover:scale-105 font-mono text-xs"
                  >
                    <Edit2 size={12} />
                    인증서 추가
                  </button>
                )}
              </div>

              {/* Certifications and achievements edit panel */}
              <AnimatePresence>
                {editingSection === 'certs' && (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="absolute -inset-x-2 sm:inset-x-0 -top-4 -bottom-4 z-40 bg-surface-container-lowest/98 backdrop-blur-md rounded-xl p-5 border border-secondary/30 overflow-y-auto space-y-4 shadow-2xl"
                  >
                    <div className="flex justify-between items-center pb-2 border-b border-outline-variant/30">
                      <div className="flex items-center gap-2 font-mono">
                        <Award size={18} className="text-secondary" />
                        <h4 className="text-sm font-bold text-on-surface">자격 배지 자산 관리</h4>
                      </div>
                      <button onClick={() => setEditingSection(null)} className="text-on-surface-variant hover:text-on-surface">
                        <X size={18} />
                      </button>
                    </div>

                    {/* New Certificate Add form */}
                    <div className="p-3 bg-surface-container border border-outline-variant/20 rounded-xl space-y-3 font-sans text-xs">
                      <p className="font-mono text-[11px] font-bold text-primary-container flex items-center gap-1">
                        <Plus size={13} /> 새 증명서/뱃지 아이템 정보 추가
                      </p>
                      <div className="space-y-2">
                        <div>
                          <label className="text-[10px] text-on-surface-variant">인증서/과정/타이틀 명칭</label>
                          <input 
                            type="text" 
                            placeholder="Pybricks Robot Builder"
                            value={newCertItem.title}
                            onChange={e => setNewCertItem({ ...newCertItem, title: e.target.value })}
                            className="w-full bg-surface-container-low border border-outline-variant/30 rounded px-2.5 py-1 text-on-surface focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-on-surface-variant">소속 기관 또는 난이도 세부 세션 정보</label>
                          <input 
                            type="text" 
                            placeholder="INTERMEDIATE SPEED CONTROLS"
                            value={newCertItem.level}
                            onChange={e => setNewCertItem({ ...newCertItem, level: e.target.value })}
                            className="w-full bg-surface-container-low border border-outline-variant/30 rounded px-2.5 py-1 text-on-surface focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-[10px] text-on-surface-variant font-mono">대표 데코 아이콘 선택:</label>
                          <select 
                            value={newCertItem.iconType}
                            onChange={e => setNewCertItem({ ...newCertItem, iconType: e.target.value })}
                            className="bg-surface-container-low border border-outline-variant/30 rounded px-2 py-1 text-[11px] focus:outline-none text-on-surface font-mono"
                          >
                            <option value="award">품질 뱃지 (Award)</option>
                            <option value="radar">레이더 센서 (Radar)</option>
                            <option value="cog">톱니 매커니즘 (Gear)</option>
                            <option value="file">코딩 가이드 (Code File)</option>
                            <option value="bulb">문제해결 전구 (Idea Bulb)</option>
                          </select>
                        </div>
                      </div>
                      <button 
                        onClick={addCert}
                        className="w-full p-2 bg-secondary text-on-secondary-fixed font-bold text-xs rounded hover:bg-opacity-90 flex items-center justify-center gap-1 font-mono"
                      >
                        <Plus size={14} /> 목록 리스트에 삽입
                      </button>
                    </div>

                    {/* Exiting badges previewed */}
                    <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                      {editCerts.map(c => (
                        <div key={c.id} className="flex p-2 items-center justify-between rounded bg-surface-container-low border border-outline-variant/10 text-xs">
                          <span className="font-semibold text-on-surface">{c.title}</span>
                          <button 
                            onClick={() => deleteCert(c.id)}
                            className="text-[#FF5F56] hover:bg-[#FF5F56]/15 p-1 rounded"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end gap-2 border-t border-outline-variant/20 pt-2 font-mono">
                      <button 
                        onClick={() => setEditingSection(null)}
                        className="text-xs text-on-surface-variant px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high"
                      >
                        닫기
                      </button>
                      <button 
                        onClick={saveCerts}
                        className="text-xs bg-primary-container text-on-primary-container px-3.5 py-1 rounded font-bold flex items-center gap-1"
                      >
                        <Check size={14} /> 일괄 수정사항 저장
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <SpotlightCard className="border-l-4 border-l-tertiary-container p-6 space-y-8">
                {certificates.length === 0 ? (
                  <p className="text-xs text-on-surface-variant font-mono">뱃지 데이터 자산이 존재하지 않습니다.</p>
                ) : (
                  certificates.map((cert: any) => {
                    let iconChild = <Award size={28} />;
                    if (cert.iconType === 'radar') iconChild = <Radar size={28} />;
                    else if (cert.iconType === 'cog') iconChild = <Cog size={28} />;
                    else if (cert.iconType === 'file') iconChild = <FileCode size={28} />;
                    else if (cert.iconType === 'bulb') iconChild = <Lightbulb size={28} />;

                    return (
                      <BadgeItem 
                        key={cert.id}
                        icon={iconChild}
                        title={cert.title}
                        level={cert.level}
                      />
                    );
                  })
                )}
              </SpotlightCard>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

function NavAnchor({ href, icon, label, shortLabel }: { href: string, icon: React.ReactNode, label: string, shortLabel: string }) {
  return (
    <a 
      href={href} 
      className="flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface-variant border border-outline-variant/10 hover:border-primary-container/30 hover:text-primary-container transition-all group shrink-0"
      onClick={(e) => {
        e.preventDefault();
        const element = document.querySelector(href);
        if (element) {
          const offset = 80;
          const bodyRect = document.body.getBoundingClientRect().top;
          const elementRect = element.getBoundingClientRect().top;
          const elementPosition = elementRect - bodyRect;
          const offsetPosition = elementPosition - offset;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
        }
      }}
    >
      <span className="group-hover:scale-110 transition-transform">{icon}</span>
      <span className="text-[12px] font-bold tracking-tight hidden sm:inline whitespace-nowrap uppercase">{label}</span>
      <span className="text-[10px] font-bold tracking-tight sm:hidden whitespace-nowrap uppercase">{shortLabel}</span>
    </a>
  );
}

function TimelineCard({ year, project, title, tags, description, icon, color }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, x: -10 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      className="relative"
    >
      <div className={`absolute -left-[24px] top-1 size-4 rounded-full bg-surface border-2 flex items-center justify-center ${color === 'secondary' ? 'border-secondary-container' : 'border-primary-container'}`}>
        <div className={`size-2 rounded-full ${color === 'secondary' ? 'bg-secondary shadow-[0_0_8px_#ddb7ff]' : 'bg-primary-container shadow-[0_0_8px_#00f0ff]'}`}></div>
      </div>
      <SpotlightCard className="p-4 space-y-2">
        <p className={`font-mono text-[11px] ${color === 'secondary' ? 'text-secondary' : 'text-primary-container'}`}>
          {year} • {project}
        </p>
        <h4 className="text-lg font-bold text-on-surface">{title}</h4>
        {tags && tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag: string) => (
              <span key={tag} className="bg-surface-container-high px-2 py-0.5 rounded text-[10px] font-mono text-primary uppercase">
                {tag}
              </span>
            ))}
          </div>
        )}
        <div className="flex items-start gap-2 text-sm text-on-surface-variant mt-2">
          <span className="text-primary mt-0.5">{icon}</span>
          <span>{description}</span>
        </div>
      </SpotlightCard>
    </motion.div>
  );
}

function BadgeItem({ icon, title, level }: any) {
  return (
    <div className="flex items-center gap-4">
      <div className="size-10 rounded-lg bg-tertiary-container/10 flex items-center justify-center text-tertiary-container">
        {icon}
      </div>
      <div>
        <p className="font-bold text-on-surface">{title}</p>
        <p className="text-[10px] font-mono text-tertiary-container/80 tracking-wider font-bold uppercase">{level}</p>
      </div>
    </div>
  );
}

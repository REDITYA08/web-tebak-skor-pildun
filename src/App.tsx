/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Trophy, 
  Coins, 
  Gift, 
  History, 
  Play, 
  CheckCircle2, 
  AlertTriangle, 
  Calendar, 
  Sparkles, 
  Clock, 
  ArrowRight, 
  Lock, 
  Gamepad2, 
  Check, 
  RotateCcw, 
  Info, 
  X, 
  TrendingUp, 
  Copy, 
  Tv, 
  Activity, 
  Volume2, 
  VolumeX, 
  Share2, 
  Search,
  CheckCircle,
  HelpCircle,
  Smartphone,
  Wallet,
  Shirt,
  Award,
  Headphones,
  Coffee,
  Utensils
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Match, RewardItem, Claim, LeaderboardEntry } from './types';
import { INITIAL_MATCHES, INITIAL_REWARDS, INITIAL_LEADERBOARD } from './mockData';
import { synth } from './utils/audio';

export default function App() {
  // --- Persistent Local States ---
  const [points, setPoints] = useState<number>(() => {
    const saved = localStorage.getItem('wc_user_points');
    return saved ? parseInt(saved, 10) : 1500;
  });

  const [matches, setMatches] = useState<Match[]>(() => {
    const saved = localStorage.getItem('wc_matches');
    return saved ? JSON.parse(saved) : INITIAL_MATCHES;
  });

  const [rewards, setRewards] = useState<RewardItem[]>(() => {
    const saved = localStorage.getItem('wc_rewards');
    return saved ? JSON.parse(saved) : INITIAL_REWARDS;
  });

  const [claims, setClaims] = useState<Claim[]>(() => {
    const saved = localStorage.getItem('wc_claims');
    return saved ? JSON.parse(saved) : [];
  });

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => {
    const saved = localStorage.getItem('wc_leaderboard');
    return saved ? JSON.parse(saved) : INITIAL_LEADERBOARD;
  });

  const [isAudioEnabled, setIsAudioEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('wc_audio_enabled');
    return saved !== 'false';
  });

  // --- UI Interactivity States ---
  const [activeTab, setActiveTab] = useState<'matches' | 'rewards' | 'claims' | 'leaderboard'>('matches');
  const [matchFilter, setMatchFilter] = useState<'all' | 'upcoming' | 'finished'>('all');
  const [rewardSearch, setRewardSearch] = useState<string>('');
  const [rewardCategory, setRewardCategory] = useState<'all' | 'voucher' | 'jersey' | 'gear' | 'food'>('all');
  
  // Custom alerts/toasts state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Score Predictor Temporary State (matchId -> {home, away})
  const [predictInputs, setPredictInputs] = useState<Record<string, { home: string; away: string }>>({});

  // Match Simulation Hub State
  const [simulatingMatch, setSimulatingMatch] = useState<Match | null>(null);
  const [simProgress, setSimProgress] = useState<{
    minute: number;
    scoreHome: number;
    scoreAway: number;
    logs: string[];
    isOver: boolean;
  } | null>(null);

  // Redundant validation state for claiming rewards
  const [confirmReward, setConfirmReward] = useState<RewardItem | null>(null);
  const [successClaim, setSuccessClaim] = useState<Claim | null>(null);

  // How-to-play instruction modal popup state
  const [showHowToPlay, setShowHowToPlay] = useState<boolean>(false);

  // Copy status indicators
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // Timer Ref for simulation
  const simTimerRef = useRef<NodeJS.Timeout | null>(null);

  // --- Effects ---
  useEffect(() => {
    localStorage.setItem('wc_user_points', points.toString());
  }, [points]);

  useEffect(() => {
    localStorage.setItem('wc_matches', JSON.stringify(matches));
  }, [matches]);

  useEffect(() => {
    localStorage.setItem('wc_rewards', JSON.stringify(rewards));
  }, [rewards]);

  useEffect(() => {
    localStorage.setItem('wc_claims', JSON.stringify(claims));
  }, [claims]);

  useEffect(() => {
    localStorage.setItem('wc_leaderboard', JSON.stringify(leaderboard));
  }, [leaderboard]);

  useEffect(() => {
    localStorage.setItem('wc_audio_enabled', isAudioEnabled.toString());
  }, [isAudioEnabled]);

  // Sync current user points with Leaderboard values dynamically
  useEffect(() => {
    setLeaderboard(prev => {
      const updated = prev.map(entry => {
        if (entry.isCurrentUser) {
          return { ...entry, points };
        }
        return entry;
      });
      // Re-sort rank based on points descending
      return updated
        .sort((a, b) => b.points - a.points)
        .map((entry, index) => ({ ...entry, rank: index + 1 }));
    });
  }, [points]);

  // --- Helpers & Logic ---
  const triggerAudio = (type: 'whistle' | 'coin' | 'goal' | 'error') => {
    if (!isAudioEnabled) return;
    if (type === 'whistle') synth.playWhistle();
    else if (type === 'coin') synth.playCoin();
    else if (type === 'goal') synth.playGoalCheer();
    else if (type === 'error') synth.playError();
  };

  const showToastMsg = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const handlePredictChange = (matchId: string, side: 'home' | 'away', val: string) => {
    const cleanVal = val.replace(/[^0-9]/g, '');
    setPredictInputs(prev => ({
      ...prev,
      [matchId]: {
        ...prev[matchId],
        [side]: cleanVal
      }
    }));
  };

  // Submit Prediction
  const handleSavePrediction = (matchId: string) => {
    const input = predictInputs[matchId];
    if (!input || input.home === '' || input.away === '') {
      triggerAudio('error');
      showToastMsg('Harap masukkan kedua skor dengan valid!', 'error');
      return;
    }

    const homeScore = parseInt(input.home, 10);
    const awayScore = parseInt(input.away, 10);

    setMatches(prev => prev.map(m => {
      if (m.id === matchId) {
        return {
          ...m,
          predictionHome: homeScore,
          predictionAway: awayScore
        };
      }
      return m;
    }));

    triggerAudio('coin');
    showToastMsg('Prediksi skor berhasil disimpan! Tunggu laga untuk disimulasikan.', 'success');
  };

  // Reset Matches to default (for demo/testing capability)
  const handleResetDemoState = () => {
    if (window.confirm('Apakah Anda ingin mereset ulang semua data tebakan & poin ke awal untuk simulasi kembali?')) {
      localStorage.removeItem('wc_user_points');
      localStorage.removeItem('wc_matches');
      localStorage.removeItem('wc_rewards');
      localStorage.removeItem('wc_claims');
      localStorage.removeItem('wc_leaderboard');
      setPoints(1500);
      setMatches(INITIAL_MATCHES);
      setRewards(INITIAL_REWARDS);
      setClaims([]);
      setLeaderboard(INITIAL_LEADERBOARD);
      setPredictInputs({});
      setActiveTab('matches');
      triggerAudio('whistle');
      showToastMsg('Semua data pertandingan dan poin berhasil di-reset!', 'info');
    }
  };

  // --- Simulation Implementation ---
  const startMatchSimulation = (match: Match) => {
    if (match.predictionHome === undefined || match.predictionAway === undefined) {
      triggerAudio('error');
      showToastMsg('Tebak skor terlebih dahulu sebelum memulai simulasi pertandingan ini!', 'error');
      return;
    }

    setSimulatingMatch(match);
    triggerAudio('whistle');

    // Starting simulation states
    setSimProgress({
      minute: 0,
      scoreHome: 0,
      scoreAway: 0,
      logs: ['⚽ Kickoff babak pertama resmi dimulai! Wasit meniup peluit kickoff.'],
      isOver: false
    });
  };

  // Live Simulation ticker simulation
  useEffect(() => {
    if (!simulatingMatch || !simProgress || simProgress.isOver) return;

    const soccerEvents = [
      'Terjadi perebutan sengit di lapangan tengah.',
      'Upaya terobosan yang cerdik dihalau garis pertahanan lawan.',
      'Tendangan sudut dihadiahkan akibat duel udara sengit di kotak penalti.',
      'Serangan balik kilat membentur tiang gawang luar!',
      'Peluit ditiup! Pelanggaran keras di luar kotak penalti.',
      'Penyelamatan akrobatik yang magis oleh barisan penjaga gawang.',
      'Kemelut hebat di mulut gawang masih bisa dibuang jauh.',
      'Aksi gocek lincah penyerang sayap memukau puluhan ribu suporter stadium.',
      'Umpan lambung matang menyilang meleset tipis dari jangkauan sundulan.'
    ];

    const intervalTime = 1200; // time per tick (ms)

    simTimerRef.current = setTimeout(() => {
      const nextMin = simProgress.minute + 15;
      let nextHomeScore = simProgress.scoreHome;
      let nextAwayScore = simProgress.scoreAway;
      let newLog = '';

      if (nextMin === 45) {
        newLog = `⏸️ Babak pertama selesai. Istirahat sejenak dengan skor sementara ${simProgress.scoreHome}-${simProgress.scoreAway}.`;
      } else if (nextMin === 90) {
        newLog = `🏁 Peluit akhir pertandingan ditiup! Laga selesai dengan hasil akhir ${nextHomeScore}-${nextAwayScore}.`;
        
        // Finalize Match Prediction & Calculate User Points
        const userPredHome = simulatingMatch.predictionHome!;
        const userPredAway = simulatingMatch.predictionAway!;
        
        // Math matches
        const isActualHomeWin = nextHomeScore > nextAwayScore;
        const isActualAwayWin = nextHomeScore < nextAwayScore;
        const isActualDraw = nextHomeScore === nextAwayScore;

        const isPredHomeWin = userPredHome > userPredAway;
        const isPredAwayWin = userPredHome < userPredAway;
        const isPredDraw = userPredHome === userPredAway;

        const correctOutcome = (isActualHomeWin && isPredHomeWin) || 
                               (isActualAwayWin && isPredAwayWin) || 
                               (isActualDraw && isPredDraw);
        
        const exactScore = (nextHomeScore === userPredHome) && (nextAwayScore === userPredAway);

        let earned = 0;
        let outcomeMsg = '';

        if (exactScore) {
          earned = 300;
          outcomeMsg = `🎉 LUAR BIASA! Prediksi SKOR TEPAT (${userPredHome}-${userPredAway})! Anda mendapatkan bonus +300 poin koin juara!`;
          setTimeout(() => { triggerAudio('goal'); }, 100);
          setTimeout(() => { triggerAudio('coin'); }, 600);
        } else if (correctOutcome) {
          earned = 100;
          outcomeMsg = `👏 Bagus! Prediksi PEMENANG TEPAT! Anda mendapatkan +100 poin koin.`;
          setTimeout(() => { triggerAudio('coin'); }, 150);
        } else {
          earned = 0;
          outcomeMsg = `😢 Sayang sekali, prediksi skor kali ini meleset. Hasil aktual: ${nextHomeScore}-${nextAwayScore}. Tetap semangat!`;
          setTimeout(() => { triggerAudio('error'); }, 150);
        }

        // Apply Points
        setPoints(p => p + earned);

        // Update matches state to finished
        setMatches(mList => mList.map(m => {
          if (m.id === simulatingMatch.id) {
            return {
              ...m,
              status: 'Finished',
              scoreHome: nextHomeScore,
              scoreAway: nextAwayScore,
              hasBeenProcessed: true,
              scoreEarned: earned
            };
          }
          return m;
        }));

        setSimProgress(prev => {
          if (!prev) return null;
          return {
            ...prev,
            minute: 90,
            logs: [...prev.logs, newLog, `📊 EVALUASI: ${outcomeMsg}`],
            isOver: true
          };
        });

        return;
      } else {
        // Evaluate score probabilities at random minutes
        const scoreChanceHome = Math.random();
        const scoreChanceAway = Math.random();
        const homeIsIndonesia = simulatingMatch.teamHome === 'Indonesia';
        const awayIsIndonesia = simulatingMatch.teamAway === 'Indonesia';

        // Add fun bias for Indonesia since the user requested Indonesian World Cup and it's super exciting!
        const homeThresh = homeIsIndonesia ? 0.35 : 0.20;
        const awayThresh = awayIsIndonesia ? 0.35 : 0.20;

        let scored = false;
        if (scoreChanceHome < homeThresh) {
          nextHomeScore += 1;
          newLog = `🔥 GOL UNTUK ${simulatingMatch.teamHome.toUpperCase()}! Umpan jitu dikonversi menjadi penyelesaian klinis! Skor ${nextHomeScore}-${nextAwayScore} (${nextMin}')`;
          scored = true;
        } else if (scoreChanceAway < awayThresh) {
          nextAwayScore += 1;
          newLog = `🔥 GOL UNTUK ${simulatingMatch.teamAway.toUpperCase()}! Penetrasi cepat memecah garis pertahanan! Skor ${nextHomeScore}-${nextAwayScore} (${nextMin}')`;
          scored = true;
        } else {
          // Standard comment
          const randComment = soccerEvents[Math.floor(Math.random() * soccerEvents.length)];
          newLog = `⏱️ ${nextMin}': ${randComment}`;
        }

        if (scored) {
          triggerAudio('whistle');
        }
      }

      setSimProgress(prev => {
        if (!prev) return null;
        return {
          ...prev,
          minute: nextMin,
          scoreHome: nextHomeScore,
          scoreAway: nextAwayScore,
          logs: [...prev.logs, newLog]
        };
      });

    }, intervalTime);

    return () => {
      if (simTimerRef.current) clearTimeout(simTimerRef.current);
    };
  }, [simulatingMatch, simProgress]);

  // Handle Instant simulation speedup
  const handleInstantComplete = () => {
    if (!simulatingMatch || !simProgress || simProgress.isOver) return;
    
    if (simTimerRef.current) clearTimeout(simTimerRef.current);
    
    // Generate realistic random outcome scores
    // Add bias to Indonesia
    const limit = 4;
    const finalHome = Math.floor(Math.random() * limit);
    const finalAway = Math.floor(Math.random() * limit);

    // Run finalization calculations
    const userPredHome = simulatingMatch.predictionHome!;
    const userPredAway = simulatingMatch.predictionAway!;
    
    const isActualHomeWin = finalHome > finalAway;
    const isActualAwayWin = finalHome < finalAway;
    const isActualDraw = finalHome === finalAway;

    const isPredHomeWin = userPredHome > userPredAway;
    const isPredAwayWin = userPredHome < userPredAway;
    const isPredDraw = userPredHome === userPredAway;

    const correctOutcome = (isActualHomeWin && isPredHomeWin) || 
                           (isActualAwayWin && isPredAwayWin) || 
                           (isActualDraw && isPredDraw);
    
    const exactScore = (finalHome === userPredHome) && (finalAway === userPredAway);

    let earned = 0;
    let outcomeMsg = '';

    if (exactScore) {
      earned = 300;
      outcomeMsg = `🎉 LUAR BIASA! Prediksi SKOR TEPAT (${userPredHome}-${userPredAway})! Anda mendapatkan bonus +300 poin koin juara!`;
      setTimeout(() => { triggerAudio('goal'); }, 100);
      setTimeout(() => { triggerAudio('coin'); }, 600);
    } else if (correctOutcome) {
      earned = 100;
      outcomeMsg = `👏 Bagus! Prediksi PEMENANG TEPAT! Anda mendapatkan +100 poin koin.`;
      setTimeout(() => { triggerAudio('coin'); }, 150);
    } else {
      earned = 0;
      outcomeMsg = `Sayang sekali, prediksi skor kali ini masih belum tepat. Hasil aktual: ${finalHome}-${finalAway}. Tetap semangat!`;
      setTimeout(() => { triggerAudio('error'); }, 150);
    }

    setPoints(p => p + earned);

    setMatches(mList => mList.map(m => {
      if (m.id === simulatingMatch.id) {
        return {
          ...m,
          status: 'Finished',
          scoreHome: finalHome,
          scoreAway: finalAway,
          hasBeenProcessed: true,
          scoreEarned: earned
        };
      }
      return m;
    }));

    setSimProgress({
      minute: 90,
      scoreHome: finalHome,
      scoreAway: finalAway,
      logs: [
        ...simProgress.logs,
        `⚡ Simulasi dipercepat oleh Manajer...`,
        `🏁 Peluit akhir berbunyi instan! Pertandingan selesai dengan hasil akhir ${finalHome}-${finalAway}.`,
        `📊 EVALUASI: ${outcomeMsg}`
      ],
      isOver: true
    });

    triggerAudio('whistle');
  };

  // Close simulation modal
  const handleCloseSimulation = () => {
    if (simTimerRef.current) clearTimeout(simTimerRef.current);
    setSimulatingMatch(null);
    setSimProgress(null);
  };

  // --- Claim Reward System ---
  const handleInitiateClaim = (item: RewardItem) => {
    if (points < item.price) {
      triggerAudio('error');
      showToastMsg(`Koin Anda tidak mencukupi untuk menukar ${item.name}! Kumpulkan lebih banyak koin dengan menebak skor.`, 'error');
      return;
    }
    if (item.stock <= 0) {
      triggerAudio('error');
      showToastMsg('Maaf, stok hadiah ini telah habis terdistribusikan!', 'error');
      return;
    }
    setConfirmReward(item);
  };

  const handleExecuteClaim = () => {
    if (!confirmReward) return;

    const item = confirmReward;
    if (points < item.price || item.stock <= 0) {
      triggerAudio('error');
      setConfirmReward(null);
      return;
    }

    // Deduct pts and stocks
    setPoints(p => p - item.price);
    setRewards(rList => rList.map(r => {
      if (r.id === item.id) {
        return { ...r, stock: r.stock - 1 };
      }
      return r;
    }));

    // Generate unique mock voucher code
    const randAlpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let codeSuffix = '';
    for (let i = 0; i < 8; i++) {
      codeSuffix += randAlpha.charAt(Math.floor(Math.random() * randAlpha.length));
    }
    const voucherClaimCode = `WC2026-${item.category.toUpperCase()}-${codeSuffix}`;

    const newClaim: Claim = {
      id: `claim_${Date.now()}`,
      itemId: item.id,
      itemName: item.name,
      price: item.price,
      voucherCode: voucherClaimCode,
      claimedAt: new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      category: item.category
    };

    setClaims(c => [newClaim, ...c]);
    setConfirmReward(null);
    setSuccessClaim(newClaim);
    triggerAudio('coin');
    showToastMsg(`Sukses menukarkan ${item.name}! Kode voucher siap diklaim.`, 'success');
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCodeId(id);
    showToastMsg('Kode voucher berhasil disalin!', 'success');
    setTimeout(() => {
      setCopiedCodeId(null);
    }, 2000);
  };

  // Category Icon Mapping helper
  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'Wallet': return <Wallet className="w-5 h-5" />;
      case 'Smartphone': return <Smartphone className="w-5 h-5" />;
      case 'Shirt': return <Shirt className="w-5 h-5" />;
      case 'Award': return <Award className="w-5 h-5" />;
      case 'Gift': return <Gift className="w-5 h-5" />;
      case 'Headphones': return <Headphones className="w-5 h-5" />;
      case 'Coffee': return <Coffee className="w-5 h-5" />;
      case 'Utensils': return <Utensils className="w-5 h-5" />;
      case 'Sparkles': return <Sparkles className="w-5 h-5" />;
      default: return <Gift className="w-5 h-5" />;
    }
  };

  // --- Filtering arrays ---
  const filteredMatches = matches.filter(m => {
    if (matchFilter === 'all') return true;
    if (matchFilter === 'upcoming') return m.status === 'Upcoming' || m.status === 'Live';
    if (matchFilter === 'finished') return m.status === 'Finished';
    return true;
  });

  const filteredRewards = rewards.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(rewardSearch.toLowerCase()) || 
                          r.description.toLowerCase().includes(rewardSearch.toLowerCase());
    const matchesCategory = rewardCategory === 'all' || r.category === rewardCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-[#0a0f1d] text-slate-100 font-sans selection:bg-emerald-500 selection:text-slate-900 overflow-x-hidden relative">
      
      {/* Visual Ambient overlay lights */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none animate-pulse-slow"></div>
      <div className="absolute top-[20%] right-1/4 w-80 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none animate-pulse-slow"></div>

      {/* --- TOP BRAND FLOATING BAR --- */}
      <header className="sticky top-0 z-40 bg-slate-950/70 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600/20 text-emerald-400 rounded-xl border border-emerald-500/30 flex items-center justify-center">
              <Trophy className="w-6 h-6 animate-bounce" id="world-cup-trophy-logo" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                Predictor Cup <span className="text-emerald-400 font-mono text-xs px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/20">2026</span>
              </h1>
              <p className="text-[10px] text-slate-400 -mt-0.5 sm:block hidden">Tebak Gacor Piala Dunia Terpercaya</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick Balance Status */}
            <motion.div 
              key={points}
              initial={{ scale: 0.9, y: -4 }}
              animate={{ scale: 1, y: 0 }}
              className="flex items-center gap-2 px-3 py-1.5 bg-[#0e1629] hover:bg-[#121c2c] text-amber-400 text-sm font-semibold rounded-xl border border-slate-800 shadow-inner group cursor-pointer transition"
              title="Koin Penebak Anda"
              onClick={() => setActiveTab('rewards')}
            >
              <Coins className="w-4 h-4 text-amber-400 group-hover:rotate-12 transition-transform" />
              <span className="font-mono text-base tracking-wide text-amber-305">
                {points.toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-amber-500 bg-amber-950/80 px-1.5 py-0.5 rounded-lg border border-amber-500/20 uppercase font-mono tracking-tighter">Koin</span>
            </motion.div>
          </div>
        </div>
      </header>

      {/* --- CORE BENTO LAYOUT CONTAINER --- */}
      <main className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8 space-y-6 pb-20">
        
        {/* UPPER BENTO GRID ROW: Spans across dynamic grid layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Card A: MAIN HERO BENTO CARD (Spans 8 cols on desktop) */}
          <section className="relative lg:col-span-8 rounded-3xl overflow-hidden border border-slate-800/80 bg-gradient-to-br from-[#0c1324] via-[#090e1a] to-emerald-950/10 shadow-2xl flex flex-col justify-between p-6 sm:p-8 min-h-[220px] group transition-all duration-300 hover:border-slate-700/60">
            {/* Visual Grid Lines */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] opacity-25" />
            <div className="absolute -top-24 -left-24 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl group-hover:bg-emerald-500/20 transition-all duration-500" />

            <div className="relative flex flex-col md:flex-row items-stretch justify-between h-full z-10 gap-6">
              {/* Left content description */}
              <div className="flex-1 flex flex-col justify-center space-y-3">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/80 text-emerald-400 text-xs font-semibold border border-emerald-500/20 w-fit">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>PREDIKSI RESMI PIALA DUNIA 2026</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                  Tebak Skor Gacor, <br/>
                  Klaim <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-300 font-black">Hadiah Mewah</span>!
                </h2>
                <p className="text-slate-400 text-xs sm:text-sm leading-relaxed max-w-lg">
                  Mainkan tebakan skor akurat Anda di pertandingan Piala Dunia 2026! Kumpulkan koin dan tukarkan instan dengan voucher belanja, saldo GoPay, OVO, atau Jersei Orisinil!
                </p>
                
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button 
                    onClick={() => setShowHowToPlay(true)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-600/10 active:scale-95 cursor-pointer"
                  >
                    <Info className="w-4 h-4" />
                    <span>Tutorial Menang Tebak</span>
                  </button>
                  <div className="flex items-center gap-3 text-[10px] text-slate-450 pl-1 font-mono">
                    <span className="flex items-center gap-1 bg-slate-900 border border-slate-800/80 px-2.5 py-1 rounded-lg"><Check className="w-3 h-3 text-emerald-400" /> Hasil: <b>+100</b></span>
                    <span className="flex items-center gap-1 bg-slate-900 border border-slate-800/80 px-2.5 py-1 rounded-lg"><Check className="w-3 h-3 text-emerald-400" /> Skor: <b>+300</b></span>
                  </div>
                </div>
              </div>

              {/* Graphical Trophy Representation */}
              <div className="relative w-full md:w-[240px] overflow-hidden flex items-center justify-center p-4 bg-slate-950/20 md:border-l border-slate-800/40 rounded-2xl group">
                <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-[#0d1425] via-transparent to-transparent z-10" />
                <img 
                  src="/src/assets/images/world_cup_banner_1779759452638.png" 
                  alt="Golden World Cup Trophy" 
                  className="max-h-[160px] w-auto object-contain rounded-xl drop-shadow-[5px_5px_15px_rgba(16,185,129,0.3)] group-hover:scale-105 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </section>

          {/* Card B: COIN PROFILE WIDGET (Spans 4 cols on desktop) */}
          <section className="lg:col-span-4 rounded-3xl overflow-hidden border border-slate-800 bg-gradient-to-br from-[#0e1629] to-[#070c16] p-6 flex flex-col justify-between shadow-2xl relative group transition-all duration-300 hover:border-slate-700/60 font-sans">
            {/* Glowing light orb behind the widget */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl pointer-events-none group-hover:bg-amber-500/10 transition-colors duration-500" />
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 font-mono">Penebak Terverifikasi</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900 border border-emerald-500/20 text-emerald-400 text-[10px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" /> Live Sync
                </span>
              </div>
              
              <div className="space-y-1">
                <div className="text-xs text-slate-400 flex items-center gap-1">
                  <span>Dompet Koin Juara</span>
                </div>
                <div 
                  className="text-3xl font-black font-mono tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-200 cursor-pointer flex items-baseline gap-1 animate-pulse"
                  onClick={() => setActiveTab('rewards')}
                  title="Klik untuk buka Toko Hadiah"
                >
                  {points.toLocaleString('id-ID')}
                  <span className="text-xs font-bold text-amber-500 font-sans tracking-normal bg-amber-950 border border-amber-500/20 px-2 py-0.5 rounded-full ml-1.5">Koin</span>
                </div>
              </div>

              {/* Dynamic Mini Bio / Status */}
              <div className="p-3 bg-slate-900 border border-slate-800 text-xs text-slate-350 space-y-1 font-mono rounded-xl">
                <div className="flex justify-between">
                  <span className="text-slate-500">Peringkat Klasemen:</span>
                  <span className="font-bold text-emerald-400">#{(leaderboard.find(u => u.isCurrentUser)?.rank) || 5} Dunia</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Pertandingan Ditebak:</span>
                  <span className="font-bold text-white">{matches.filter(m => m.predictionHome !== undefined).length} Laga</span>
                </div>
              </div>
            </div>

            {/* Quick interactive login-streak widget */}
            <div className="pt-4 mt-2 border-t border-slate-800/50 flex items-center justify-between gap-2">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((day, i) => (
                  <div 
                    key={day}
                    className={`w-5.5 h-5.5 rounded-lg flex items-center justify-center text-[10px] font-mono font-bold border transition-colors ${
                      i < 3 
                        ? 'bg-emerald-950 border-emerald-500/35 text-emerald-450' 
                        : 'bg-slate-900 border-slate-850 text-slate-600'
                    }`}
                    title={i < 3 ? `Hari ${day} Terklaim!` : `Hari ${day}`}
                  >
                    {i < 3 ? '✓' : day}
                  </div>
                ))}
              </div>
              <span className="text-[10px] text-emerald-400 font-medium font-mono">Streak: 3 Hari</span>
            </div>
          </section>

        </div>

        {/* LOWER SECTION: ASYMMETRIC BENTO GRID FOR VIEWS & SIDEBARS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT 8 COLUMNS: TAB CONTROLLER AND SUB-VIEW */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Bento Card C: TAB NAVIGATION GRID BUTTONS */}
            <div className="p-3 bg-gradient-to-r from-[#0c1223] to-[#080d19] border border-slate-800 rounded-3xl shadow-xl flex flex-wrap gap-2">
              <div className="flex flex-wrap gap-1.5 w-full select-none">
                <button
                  onClick={() => { setActiveTab('matches'); triggerAudio('coin'); }}
                  className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold rounded-2xl transition-all cursor-pointer flex-1 justify-center ${
                    activeTab === 'matches' 
                      ? 'bg-emerald-600 text-slate-950 shadow-md shadow-emerald-600/15' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                  }`}
                >
                  <Tv className="w-4 h-4" />
                  <span>Jadwal Laga</span>
                  {matches.filter(m => m.status === 'Upcoming' && !m.predictionHome).length > 0 && (
                    <span className="bg-amber-400 text-slate-950 font-mono text-[10px] px-1.5 py-0.5 rounded-full font-black">
                      {matches.filter(m => m.status === 'Upcoming' && !m.predictionHome).length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => { setActiveTab('rewards'); triggerAudio('coin'); }}
                  className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold rounded-2xl transition-all cursor-pointer flex-1 justify-center ${
                    activeTab === 'rewards' 
                      ? 'bg-emerald-600 text-slate-950 shadow-md shadow-emerald-600/15' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                  }`}
                >
                  <Gift className="w-4 h-4" />
                  <span>Toko Hadiah</span>
                  <span className="bg-slate-800 text-slate-350 font-mono text-[10px] px-1.5 py-0.5 rounded-full">
                    {rewards.length}
                  </span>
                </button>
                <button
                  onClick={() => { setActiveTab('claims'); triggerAudio('coin'); }}
                  className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold rounded-2xl transition-all cursor-pointer flex-1 justify-center ${
                    activeTab === 'claims' 
                      ? 'bg-emerald-600 text-slate-950 shadow-md shadow-emerald-600/15' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                  }`}
                >
                  <History className="w-4 h-4" />
                  <span>Klaim Saya</span>
                  {claims.length > 0 && (
                    <span className="bg-emerald-950 text-emerald-400 border border-emerald-500/20 font-mono text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                      {claims.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => { setActiveTab('leaderboard'); triggerAudio('coin'); }}
                  className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold rounded-2xl transition-all cursor-pointer flex-1 justify-center ${
                    activeTab === 'leaderboard' 
                      ? 'bg-emerald-600 text-slate-950 shadow-md shadow-emerald-600/15' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>Klasemen</span>
                </button>
              </div>
            </div>

        {/* --- VIEW SWITCHES --- */}
        <AnimatePresence mode="wait">
          
          {/* --------------------- 1. TAB MATCHES --------------------- */}
          {activeTab === 'matches' && (
            <motion.div
              key="tab-matches"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Filter controls */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#0e162a] p-4 rounded-xl border border-slate-800/80">
                <div>
                  <h3 className="font-bold text-white text-base">Jadwal Pertandingan Piala Dunia</h3>
                  <p className="text-xs text-slate-400">Pilih laga yang ingin ditebak dan mainkan live simulasi hasil laganya.</p>
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                  {(['all', 'upcoming', 'finished'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setMatchFilter(filter)}
                      className={`px-3 py-1.5 text-xs font-semibold capitalize rounded-lg border transition-all flex-1 sm:flex-initial ${
                        matchFilter === filter 
                          ? 'bg-slate-800 border-emerald-500/50 text-emerald-400' 
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {filter === 'all' && 'Semua'}
                      {filter === 'upcoming' && 'Bisa Ditebak'}
                      {filter === 'finished' && 'Selesai'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Match Card Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredMatches.length === 0 ? (
                  <div className="col-span-full py-12 text-center bg-[#0d1424] rounded-2xl border border-slate-800 p-8 flex flex-col items-center justify-center space-y-3">
                    <AlertTriangle className="w-8 h-8 text-amber-500 animate-pulse" />
                    <p className="text-slate-300 font-medium text-sm">Tidak ada jadwal pertandingan terpilih dalam filter ini.</p>
                    <button 
                      onClick={() => setMatchFilter('all')}
                      className="text-xs text-emerald-400 underline hover:text-emerald-300"
                    >
                      Kembali Tampilkan Semua Laga
                    </button>
                  </div>
                ) : (
                  filteredMatches.map((match) => {
                    const isUpcoming = match.status === 'Upcoming';
                    const isFinished = match.status === 'Finished';
                    const hasMadePrediction = match.predictionHome !== undefined && match.predictionAway !== undefined;
                    
                    return (
                      <div 
                        key={match.id}
                        className={`relative overflow-hidden rounded-2xl border transition-all duration-300 bg-gradient-to-b from-[#0f172a] to-[#0c1122] ${
                          isFinished 
                            ? 'border-slate-800/80 opacity-90' 
                            : 'border-slate-800 hover:border-slate-700 shadow-lg'
                        }`}
                      >
                        {/* Match card high visual background highlight */}
                        <div className="absolute top-0 left-0 right-0 h-[3px] bg-slate-800" />
                        {hasMadePrediction && !isFinished && (
                          <div className="absolute top-0 left-0 right-0 h-[3px] bg-emerald-500" />
                        )}

                        {/* Top Metadata */}
                        <div className="p-4 pb-0 flex items-center justify-between text-xs">
                          <span className="font-semibold tracking-wider text-slate-400 uppercase font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                            {match.stage}
                          </span>
                          <span className="text-slate-400 flex items-center gap-1 font-mono">
                            <Clock className="w-3.5 h-3.5 text-slate-500" />
                            {match.dateStr}
                          </span>
                        </div>

                        {/* Middle Match Flag & Teams representation */}
                        <div className="p-6 flex items-center justify-between gap-4">
                          {/* Home team */}
                          <div className="flex flex-col items-center flex-1 text-center space-y-2">
                            <span className="text-4xl drop-shadow-md select-none filter group-hover:scale-110 transition-transform">
                              {match.flagHome}
                            </span>
                            <span className="font-bold text-white tracking-tight text-sm sm:text-base">
                              {match.teamHome}
                            </span>
                          </div>

                          {/* VS / Score representation */}
                          <div className="flex flex-col items-center justify-center space-y-1">
                            {isFinished ? (
                              <div className="flex items-center gap-2 font-mono text-2xl sm:text-3xl font-extrabold text-white bg-slate-950 px-4 py-1.5 rounded-xl border border-slate-800 tracking-wider">
                                <span>{match.scoreHome}</span>
                                <span className="text-slate-600 text-xl">:</span>
                                <span>{match.scoreAway}</span>
                              </div>
                            ) : (
                              <div className="text-slate-500 font-bold uppercase text-[10px] tracking-widest bg-slate-900 border border-slate-800 px-3 py-1 rounded-full px-2.5">
                                VS
                              </div>
                            )}
                            <div className="text-slate-500 font-mono text-[10px]">
                              {isFinished ? (
                                <span className="text-emerald-400 font-semibold uppercase flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> SELESAI
                                </span>
                              ) : (
                                <span className="text-amber-400 font-semibold uppercase animate-pulse">BELUM MULAI</span>
                              )}
                            </div>
                          </div>

                          {/* Away team */}
                          <div className="flex flex-col items-center flex-1 text-center space-y-2">
                            <span className="text-4xl drop-shadow-md select-none transform transition-transform">
                              {match.flagAway}
                            </span>
                            <span className="font-bold text-white tracking-tight text-sm sm:text-base">
                              {match.teamAway}
                            </span>
                          </div>
                        </div>

                        {/* Input prediction state OR Result outcome state */}
                        <div className="p-4 bg-slate-950/50 border-t border-slate-800/80 flex flex-col space-y-3">
                          
                          {/* Case 1: Match is upcoming and user hasn't predicted yet */}
                          {isUpcoming && !hasMadePrediction && (
                            <div className="space-y-3">
                              <div className="text-xs font-semibold text-slate-300 flex items-center gap-1">
                                <Gamepad2 className="w-4 h-4 text-emerald-400" />
                                <span>Masukkan Prediksi Skor Tebakanmu:</span>
                              </div>
                              <div className="flex items-center justify-center gap-3">
                                <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 w-20">
                                  <span className="text-xs text-slate-400 text-left w-full font-mono">{match.teamHome.slice(0, 3).toUpperCase()}</span>
                                  <input 
                                    type="text" 
                                    maxLength={2}
                                    placeholder="0"
                                    value={predictInputs[match.id]?.home || ''}
                                    onChange={(e) => handlePredictChange(match.id, 'home', e.target.value)}
                                    className="w-full bg-transparent text-center font-mono font-bold text-yellow-400 text-base focus:outline-none"
                                  />
                                </div>
                                <span className="text-slate-600 font-bold">-</span>
                                <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 w-20">
                                  <input 
                                    type="text" 
                                    maxLength={2}
                                    placeholder="0"
                                    value={predictInputs[match.id]?.away || ''}
                                    onChange={(e) => handlePredictChange(match.id, 'away', e.target.value)}
                                    className="w-full bg-transparent text-center font-mono font-bold text-yellow-400 text-base focus:outline-none"
                                  />
                                  <span className="text-xs text-slate-400 text-right w-full font-mono">{match.teamAway.slice(0, 3).toUpperCase()}</span>
                                </div>

                                <button
                                  onClick={() => handleSavePrediction(match.id)}
                                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-extrabold rounded-lg transition-all focus:ring-1 focus:ring-emerald-400 flex-1 active:scale-95"
                                >
                                  Simpan Tebakan
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Case 2: Match is upcoming and user HAS predicted */}
                          {isUpcoming && hasMadePrediction && (
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                <div>
                                  <span className="text-slate-400">Prediksi Anda:</span>
                                  <span className="ml-1.5 font-mono text-yellow-400 font-bold text-sm bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                                    {match.teamHome} {match.predictionHome} - {match.predictionAway} {match.teamAway}
                                  </span>
                                </div>
                              </div>
                              
                              <div className="flex gap-2 w-full sm:w-auto">
                                <button
                                  onClick={() => {
                                    // Remove prediction to allow rewriting
                                    setMatches(prev => prev.map(m => {
                                      if (m.id === match.id) {
                                        return { ...m, predictionHome: undefined, predictionAway: undefined };
                                      }
                                      return m;
                                    }));
                                  }}
                                  className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 rounded-lg text-[11px] transition-all"
                                  title="Edit Tebakan"
                                >
                                  Ubah
                                </button>
                                <button
                                  onClick={() => startMatchSimulation(match)}
                                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold rounded-lg text-[11px] transition-all flex items-center gap-1 shrink-0 animate-pulse active:scale-95 shadow-md shadow-emerald-500/10"
                                >
                                  <Play className="w-3 h-3 fill-slate-950 text-slate-950" />
                                  Simulasikan Laga Live
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Case 3: Match is finished and user has prediction outcome */}
                          {isFinished && (
                            <div className="flex items-center justify-between text-xs py-1">
                              <div className="space-y-1">
                                {match.predictionHome !== undefined ? (
                                  <div className="text-slate-400">
                                    Prediksi Tebakan Anda: <span className="font-mono text-slate-300 font-bold">({match.predictionHome} - {match.predictionAway})</span>
                                  </div>
                                ) : (
                                  <div className="text-slate-500 italic">Anda tidak memasukkan prediksi untuk laga ini.</div>
                                )}
                              </div>

                              <div>
                                {match.predictionHome !== undefined ? (
                                  match.scoreEarned && match.scoreEarned > 0 ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-950 text-amber-300 border border-amber-400/20 font-bold font-mono">
                                      <Coins className="w-3.5 h-3.5 text-amber-400 animate-bounce" />
                                      +{match.scoreEarned} Koin!
                                    </span>
                                  ) : (
                                    <span className="px-2 py-1 rounded bg-rose-950/40 text-rose-300 border border-rose-950 font-mono">
                                      Meleset (+0 Koin)
                                    </span>
                                  )
                                ) : (
                                  <span className="text-slate-600 font-mono">Terkunci</span>
                                )}
                              </div>
                            </div>
                          )}

                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}

          {/* --------------------- 2. TAB TOKO HADIAH --------------------- */}
          {activeTab === 'rewards' && (
            <motion.div
              key="tab-rewards"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="bg-[#0e162a] p-4 rounded-xl border border-slate-800 flex flex-col md:flex-row gap-4 items-center justify-between">
                <div>
                  <h3 className="font-bold text-white text-base">Toko Penukaran Hadiah Piala Dunia</h3>
                  <p className="text-xs text-slate-400">Tukarkan poin koin yang Anda kumpulkan dengan voucher, saldo e-wallet, atau jersei timnas original! Pengantaran instan 24 jam.</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                  {/* Search Bar */}
                  <div className="relative w-full sm:w-60">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      placeholder="Cari hadiah..."
                      value={rewardSearch}
                      onChange={(e) => setRewardSearch(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-emerald-500/50 text-slate-200"
                    />
                    {rewardSearch && (
                      <button 
                        onClick={() => setRewardSearch('')}
                        className="absolute right-2.5 top-2.5 text-slate-500 hover:text-slate-300"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Filter category */}
                  <select
                    value={rewardCategory}
                    onChange={(e) => setRewardCategory(e.target.value as any)}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-emerald-500/50 text-slate-300"
                  >
                    <option value="all">Semua Kategori</option>
                    <option value="voucher">E-Wallet & Belanja</option>
                    <option value="jersey">Jersei Timnas</option>
                    <option value="gear">Gaming & Bola</option>
                    <option value="food">Makanan & Kopi</option>
                  </select>
                </div>
              </div>

              {/* Rewards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredRewards.length === 0 ? (
                  <div className="col-span-full py-12 text-center bg-[#0d1424] rounded-2xl border border-slate-800 p-8 flex flex-col items-center justify-center space-y-3">
                    <Gift className="w-8 h-8 text-slate-600 animate-pulse" />
                    <p className="text-slate-400 font-medium text-sm">Tidak menemukan hadiah yang sesuai dengan pencarian Anda.</p>
                  </div>
                ) : (
                  filteredRewards.map((item) => {
                    const isAffordable = points >= item.price;
                    const isOutOfStock = item.stock <= 0;
                    
                    return (
                      <div 
                        key={item.id}
                        className={`group relative rounded-2xl border bg-[#0f172a] hover:bg-[#121b30] transition-all duration-300 flex flex-col ${
                          isOutOfStock 
                            ? 'border-slate-900 opacity-60' 
                            : 'border-slate-800 hover:border-slate-700/80 shadow-md hover:shadow-lg'
                        }`}
                      >
                        {/* Cost Tag Overlay */}
                        <div className="absolute top-3 right-3 z-10">
                          <span className="flex items-center gap-1 px-3 py-1 bg-slate-950/90 text-amber-400 text-xs font-mono font-bold rounded-full border border-amber-400/20 shadow-md">
                            <Coins className="w-3 h-3 text-amber-400" />
                            {item.price.toLocaleString('id-ID')} Poin
                          </span>
                        </div>

                        {/* Gift Header Category Icon Showcase */}
                        <div className="p-5 pb-2 flex items-start gap-4">
                          <div className={`p-3.5 rounded-xl border flex items-center justify-center shrink-0 ${
                            isOutOfStock 
                              ? 'bg-slate-900 border-slate-800 text-slate-500' 
                              : item.category === 'jersey' ? 'bg-indigo-950/60 border-indigo-500/20 text-indigo-400'
                              : item.category === 'gear' ? 'bg-cyan-950/60 border-cyan-500/20 text-cyan-400'
                              : item.category === 'food' ? 'bg-amber-950/60 border-amber-500/20 text-amber-400'
                              : 'bg-emerald-950/60 border-emerald-500/20 text-emerald-400'
                          }`}>
                            {getCategoryIcon(item.iconName)}
                          </div>
                          <div className="space-y-1">
                            {/* Category badge */}
                            <span className="text-[10px] tracking-widest font-bold uppercase text-slate-400 font-mono">
                              {item.category === 'voucher' && 'E-Wallet / Voucher'}
                              {item.category === 'jersey' && 'Jersei Original'}
                              {item.category === 'gear' && 'Perlengkapan Bola'}
                              {item.category === 'food' && 'Kuliner / Cafe'}
                            </span>
                            <h4 className="font-bold text-white tracking-tight text-sm group-hover:text-amber-300 transition-colors">
                              {item.name}
                            </h4>
                          </div>
                        </div>

                        {/* Gift Description info */}
                        <div className="px-5 py-2 flex-grow space-y-3">
                          <p className="text-slate-400 text-xs leading-relaxed">
                            {item.description}
                          </p>

                          {/* Stock status indicator */}
                          <div className="flex items-center justify-between text-[11px] pt-1">
                            <span className="text-slate-500">Stok Tersedia:</span>
                            {isOutOfStock ? (
                              <span className="text-rose-400 bg-rose-950/50 px-2 py-0.5 rounded font-semibold font-mono">HABIS</span>
                            ) : (
                              <span className="text-emerald-400 font-mono font-bold bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-500/10">
                                {item.stock} unit
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Redeem Trigger Button */}
                        <div className="p-4 bg-slate-950/40 border-t border-slate-800/80 rounded-b-2xl mt-2 select-none">
                          {isOutOfStock ? (
                            <button 
                              disabled 
                              className="w-full py-2.5 bg-slate-900 border border-slate-800 text-slate-500 text-xs font-bold rounded-lg cursor-not-allowed uppercase"
                            >
                              Stok Habis
                            </button>
                          ) : isAffordable ? (
                            <button 
                              onClick={() => handleInitiateClaim(item)}
                              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-bold rounded-lg transition-all active:scale-[0.98] cursor-pointer shadow-md shadow-emerald-600/10 hover:shadow-emerald-600/20 uppercase"
                            >
                              Tukarkan Sekarang
                            </button>
                          ) : (
                            <div className="space-y-2">
                              <button 
                                disabled
                                className="w-full py-2.5 bg-slate-900 border border-slate-800 text-slate-500 text-xs font-bold rounded-lg cursor-not-allowed flex items-center justify-center gap-1.5 uppercase"
                              >
                                <Lock className="w-3.5 h-3.5" />
                                Koin Tidak Cukup
                              </button>
                              {/* Progress bar info to explain how many points left */}
                              <div className="space-y-1">
                                <div className="flex justify-between text-[9px] text-slate-500">
                                  <span>Progres Koin</span>
                                  <span>{points}/{item.price} pts</span>
                                </div>
                                <div className="w-full bg-slate-900 h-1 rounded-full overflow-hidden">
                                  <div 
                                    className="bg-amber-400 h-full rounded-full"
                                    style={{ width: `${Math.min((points / item.price) * 100, 100)}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}

          {/* --------------------- 3. TAB CLAIMS --------------------- */}
          {activeTab === 'claims' && (
            <motion.div
              key="tab-claims"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="bg-[#0e162a] p-5 rounded-xl border border-slate-800">
                <h3 className="font-bold text-white text-base">Hadiah Saya & Riwayat Klaim</h3>
                <p className="text-xs text-slate-400">Gunakan kode voucher di bawah ini untuk menukarkan merchandise piala dunia Anda. Salin kode dan serahkan ke bagian CS atau masukkan di aplikasi terkait.</p>
              </div>

              {claims.length === 0 ? (
                <div className="py-16 text-center bg-[#0d1424] rounded-2xl border border-slate-800 p-8 flex flex-col items-center justify-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-600">
                    <History className="w-8 h-8" />
                  </div>
                  <div className="space-y-1.5 max-w-sm">
                    <h4 className="font-bold text-white text-md">Belum Ada Hadiah Diklaim</h4>
                    <p className="text-slate-400 text-xs leading-relaxed">Anda belum pernah menukarkan poin dengan hadiah. Silakan kumpulkan koin dari tebakan skor piala dunia dan gunakan di Toko Hadiah.</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('matches')}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-lg transition-all"
                  >
                    Mulai Tebak Skor Sekarang
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {claims.map((claim) => (
                    <div 
                      key={claim.id}
                      className="bg-slate-950 border border-slate-800/80 p-5 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4">
                        <div className="p-3 bg-emerald-950/50 border border-emerald-500/20 text-emerald-400 rounded-lg">
                          <CheckCircle className="w-5 h-5" />
                        </div>
                        <div className="space-y-1 text-left">
                          <span className="text-[9px] font-mono tracking-wider text-slate-500 uppercase font-bold">
                            Sukses Ditukarkan pada {claim.claimedAt}
                          </span>
                          <h4 className="font-bold text-white text-sm sm:text-base">
                            {claim.itemName}
                          </h4>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400">Biaya Penukaran:</span>
                            <span className="flex items-center gap-0.5 text-xs text-amber-400 font-mono font-bold">
                              <Coins className="w-3.5 h-3.5" />
                              {claim.price.toLocaleString('id-ID')} Poin
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Code display with copy button */}
                      <div className="w-full md:w-auto bg-slate-900 border border-slate-800 px-4 py-3 rounded-lg flex items-center justify-between gap-6">
                        <div className="space-y-1">
                          <span className="text-[9px] text-slate-500 font-bold block uppercase tracking-wide">KODE VOUCHER HADIAH:</span>
                          <span className="font-mono text-sm tracking-wider font-extrabold text-slate-100 select-all block">
                            {claim.voucherCode}
                          </span>
                        </div>
                        
                        <button
                          onClick={() => copyToClipboard(claim.voucherCode, claim.id)}
                          className={`p-2 rounded-md transition-all ${
                            copiedCodeId === claim.id 
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30' 
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                          }`}
                          title="Salin Kode Voucher"
                        >
                          {copiedCodeId === claim.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* --------------------- 4. TAB LEADERBOARD --------------------- */}
          {activeTab === 'leaderboard' && (
            <motion.div
              key="tab-leaderboard"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="bg-[#0e162a] p-5 rounded-xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-white text-base">Papan Peringkat Penebak Gacor</h3>
                  <p className="text-xs text-slate-400">Tebak skor dengan benar untuk meluncur mendominasi peringkat satu dunia! Klaim hadiah tidak mengurangi total skor historis Anda di papan klasemen.</p>
                </div>
                <div className="shrink-0 flex items-center gap-2 bg-emerald-950 border border-emerald-500/20 text-emerald-400 text-xs font-semibold px-3 py-1.5 rounded-lg">
                  <TrendingUp className="w-4 h-4" />
                  <span>Statistik Live Komunitas</span>
                </div>
              </div>

              {/* Leaderboard Table Container */}
              <div className="bg-[#0f172a] rounded-2xl border border-slate-850 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800 text-xs text-slate-400 uppercase font-mono tracking-wider">
                        <th className="py-3.5 px-5 font-bold">Peringkat</th>
                        <th className="py-3.5 px-5 font-bold">Nama Penebak</th>
                        <th className="py-3.5 px-5 font-bold text-right">Akumulasi Poin Koin</th>
                        <th className="py-3.5 px-5 font-bold text-center">Status Penebak</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850/80 text-sm">
                      {leaderboard.map((user) => {
                        const isUserCurrentUser = user.isCurrentUser;
                        
                        return (
                          <tr 
                            key={user.id}
                            className={`transition-colors duration-200 ${
                              isUserCurrentUser 
                                ? 'bg-emerald-950/20 font-semibold border-l-2 border-l-emerald-500' 
                                : 'hover:bg-slate-900/40'
                            }`}
                          >
                            {/* Rank Column */}
                            <td className="py-4 px-5">
                              <div className="flex items-center gap-2">
                                {user.rank === 1 ? (
                                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-bold text-xs shadow-md">
                                    🥇
                                  </span>
                                ) : user.rank === 2 ? (
                                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-300 text-slate-900 font-bold text-xs shadow-md">
                                    🥈
                                  </span>
                                ) : user.rank === 3 ? (
                                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-700 text-slate-100 font-bold text-xs shadow-md">
                                    🥉
                                  </span>
                                ) : (
                                  <span className="font-mono text-slate-400 text-xs font-semibold pl-1.5">
                                    {user.rank}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Username Column */}
                            <td className="py-4 px-5 font-medium text-slate-200">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs text-white">
                                  {user.username.slice(0, 2).toUpperCase()}
                                </div>
                                <span className={isUserCurrentUser ? 'text-emerald-400 font-bold' : ''}>
                                  {user.username} {isUserCurrentUser && '(Anda)'}
                                </span>
                              </div>
                            </td>

                            {/* Points Column */}
                            <td className="py-4 px-5 text-right font-mono text-slate-100 font-bold">
                              <span className="text-amber-400 mr-1">★</span>
                              {user.points.toLocaleString('id-ID')}
                            </td>

                            {/* Badge state */}
                            <td className="py-4 px-5 text-center">
                              {user.rank <= 3 ? (
                                <span className="bg-amber-400/10 border border-amber-400/20 text-amber-300 text-[10px] uppercase font-bold px-2 py-0.5 rounded">
                                  MASTER GACOR
                                </span>
                              ) : (
                                <span className="text-slate-500 text-xs">Penebak Aktif</span>
                              )}
                            </td>

                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>

          </div> {/* End Left Column lg:col-span-8 */}

          {/* RIGHT 4 COLUMNS: SYSTEM SIDEBAR BENTO BRICKS */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Bento Card D: MINI LEADERBOARD BRICK */}
            <div className="p-5 bg-gradient-to-br from-[#0e1629] to-[#070c16] rounded-3xl border border-slate-800 shadow-xl relative overflow-hidden group hover:border-slate-700/60 transition duration-300">
              <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
              <div className="flex items-center justify-between mb-4">
                <span className="text-[11px] uppercase font-bold tracking-widest text-slate-550 font-mono flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-400" /> Klasemen Top 3
                </span>
                <button 
                  onClick={() => { setActiveTab('leaderboard'); triggerAudio('coin'); }}
                  className="text-xs text-emerald-400 hover:text-emerald-300 hover:underline font-mono cursor-pointer"
                >
                  Semua →
                </button>
              </div>

              <div className="space-y-2.5">
                {leaderboard.slice(0, 3).map((user, idx) => (
                  <div 
                    key={user.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800/80 hover:bg-slate-850 transition"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-xs">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}
                      </span>
                      <span className="text-xs font-semibold text-slate-200">
                        {user.username}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-amber-400">
                      ★ {user.points.toLocaleString('id-ID')}
                    </span>
                  </div>
                ))}
              </div>

              {/* Current user micro rank */}
              <div className="mt-3.5 pt-3 border-t border-slate-800/50 flex items-center justify-between text-xs text-slate-400 font-mono">
                <span>Skor Anda saat ini:</span>
                <span className="font-bold text-white bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-amber-300">
                  {points.toLocaleString('id-ID')} Pts
                </span>
              </div>
            </div>

            {/* Bento Card E: TUTORIAL STEP SHORTCUT */}
            <div className="p-5 bg-gradient-to-br from-[#0c1223] to-[#080d19] rounded-3xl border border-slate-800 shadow-xl group hover:border-slate-700/60 transition duration-300">
              <h4 className="text-xs uppercase font-bold tracking-widest text-slate-400 mb-3 flex items-center gap-1.5 font-sans">
                <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" /> Aturan Pintar
              </h4>
              <div className="space-y-3 text-xs text-slate-400 leading-relaxed">
                <div className="flex gap-2">
                  <span className="w-5 h-5 rounded bg-emerald-950 border border-emerald-500/20 flex items-center justify-center font-mono font-bold text-emerald-400 shrink-0 text-[10px]">1</span>
                  <p className="text-[11px] text-slate-400 leading-normal">Masukkan tebakan skor andalanmu sebelum laga dimulai.</p>
                </div>
                <div className="flex gap-2">
                  <span className="w-5 h-5 rounded bg-emerald-950 border border-emerald-500/20 flex items-center justify-center font-mono font-bold text-emerald-400 shrink-0 text-[10px]">2</span>
                  <p className="text-[11px] text-slate-400 leading-normal">Klik "Simulasikan Laga Live" untuk menjalankan alur laga kilat.</p>
                </div>
                <div className="flex gap-2">
                  <span className="w-5 h-5 rounded bg-emerald-950 border border-emerald-500/20 flex items-center justify-center font-mono font-bold text-emerald-400 shrink-0 text-[10px]">3</span>
                  <p className="text-[11px] text-slate-400 leading-normal">Peroleh <b className="text-emerald-450 font-mono">+300 Koin</b> tebak presisi, atau <b className="text-emerald-450 font-mono">+100 Koin</b> tebak pemenang.</p>
                </div>
              </div>
              <button 
                onClick={() => setShowHowToPlay(true)}
                className="w-full mt-4 py-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white font-bold text-[11px] rounded-xl transition cursor-pointer"
              >
                Aturan & Bantuan Lengkap
              </button>
            </div>

            {/* Bento Card F: ADMIN CONTROLS SYSTEM TRAY */}
            <div className="p-5 bg-gradient-to-br from-[#0c1223] to-[#080d19] rounded-3xl border border-slate-800 shadow-xl group hover:border-slate-700/60 transition duration-300 flex flex-col gap-3">
              <h4 className="text-xs uppercase font-bold tracking-widest text-slate-400 flex items-center gap-1.5 font-sans">
                <Gamepad2 className="w-4 h-4 text-[#10b981]" /> Kontrol Sistem
              </h4>

              <div className="flex gap-2.5 w-full">
                {/* Audio Toggle control */}
                <button 
                  onClick={() => setIsAudioEnabled(!isAudioEnabled)}
                  className={`py-2 px-3 rounded-xl border transition-all flex items-center justify-center gap-1.5 flex-1 cursor-pointer text-xs font-semibold ${
                    isAudioEnabled 
                      ? 'bg-slate-900 border-slate-800 text-emerald-400 hover:bg-slate-850' 
                      : 'bg-slate-900 border-slate-850 text-slate-500 hover:bg-slate-850'
                  }`}
                  title={isAudioEnabled ? "Matikan Efek Suara" : "Aktifkan Efek Suara"}
                >
                  {isAudioEnabled ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Audio On</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>Muted</span>
                    </>
                  )}
                </button>

                {/* Reset button */}
                <button
                  onClick={handleResetDemoState}
                  className="py-2 px-3 bg-[#be123c]/10 hover:bg-[#be123c]/20 border border-rose-950 text-rose-300 rounded-xl hover:text-rose-200 transition-all text-xs flex items-center justify-center gap-1.5 font-semibold flex-1 cursor-pointer"
                  title="Mulai Ulang Simulasi Tebakan"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Reset Data</span>
                </button>
              </div>
            </div>

          </div> {/* End Right Column lg:col-span-4 */}

        </div> {/* End Lower Grid grid-cols-12 */}

        {/* --- DYNAMIC MATCH SIMULATION LIVE MODAL/CONSOLE --- */}
        <AnimatePresence>
          {simulatingMatch && simProgress && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <motion.div 
                initial={{ scale: 0.95, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 15 }}
                className="bg-[#0b101f] border border-slate-800 rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
              >
                {/* Header info */}
                <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                    <span className="text-xs uppercase font-bold tracking-wider text-slate-300 font-mono">Consol Simulasi Live Kualifikasi</span>
                  </div>
                  
                  {!simProgress.isOver && (
                    <button
                      onClick={handleInstantComplete}
                      className="text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-3 py-1 rounded transition-colors"
                      title="Selesaikan instan tanpa menunggu waktu koin bergulir"
                    >
                      Percepat & Selesaikan
                    </button>
                  )}
                </div>

                {/* Live scoreboard show */}
                <div className="bg-slate-950 p-6 text-center border-b border-slate-800">
                  <div className="flex items-center justify-between max-w-xs mx-auto mb-3">
                    <div className="text-center">
                      <div className="text-4xl filter drop-shadow mb-1">{simulatingMatch.flagHome}</div>
                      <div className="font-bold text-white text-sm truncate w-24">{simulatingMatch.teamHome}</div>
                    </div>

                    {/* LIVE SCORE COUNTER */}
                    <div>
                      <div className="font-mono text-3xl sm:text-4xl font-extrabold tracking-widest text-[#10b981] bg-slate-900 border border-slate-800 px-5 py-2 rounded-xl">
                        {simProgress.scoreHome}:{simProgress.scoreAway}
                      </div>
                      <div className="text-slate-500 font-mono text-[10px] mt-1 uppercase tracking-widest animate-pulse">
                        Menit Ke-{simProgress.minute}'
                      </div>
                    </div>

                    <div className="text-center">
                      <div className="text-4xl filter drop-shadow mb-1">{simulatingMatch.flagAway}</div>
                      <div className="font-bold text-white text-sm truncate w-24">{simulatingMatch.teamAway}</div>
                    </div>
                  </div>

                  {/* Prediction compared tag */}
                  <div className="inline-block bg-slate-900 text-[11px] text-slate-400 px-3 py-1 rounded-full border border-slate-800 font-mono mt-1">
                    Tebakan Anda: <b className="text-yellow-400">{simulatingMatch.predictionHome} - {simulatingMatch.predictionAway}</b>
                  </div>
                </div>

                {/* Live Narrative events logging */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 font-mono text-xs bg-[#070b16] min-h-[180px] max-h-[300px] flex flex-col-reverse">
                  <div className="space-y-3">
                    {simProgress.logs.map((log, index) => (
                      <div 
                        key={index}
                        className={`p-3 rounded border text-left leading-relaxed ${
                          log.includes('GOL UNTUK') 
                            ? 'bg-emerald-950/40 border-emerald-800/40 text-emerald-300' 
                            : log.includes('EVALUASI') 
                            ? 'bg-amber-950/40 border-amber-800/40 text-amber-300 font-bold'
                            : 'bg-slate-900/60 border-slate-850 text-slate-300'
                        }`}
                      >
                        {log}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer and exit simulation triggers */}
                <div className="p-4 bg-slate-900 border-t border-slate-800 flex justify-end gap-3">
                  {simProgress.isOver ? (
                    <button
                      onClick={handleCloseSimulation}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-bold rounded-lg transition-all shadow-md shadow-emerald-500/10 active:scale-95"
                    >
                      Tutup & Ambil Hasil Koin
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 text-slate-500 text-[11px] font-mono">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" />
                      <span>Sedang Mensimulasikan Babak Pertandingan...</span>
                    </div>
                  )}
                </div>

              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* --- TOKOPEDIA CLAIM CONFIRMATION MODAL --- */}
        <AnimatePresence>
          {confirmReward && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <motion.div 
                initial={{ scale: 0.95, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 15 }}
                className="bg-[#0b101f] border border-slate-800 p-6 rounded-2xl max-w-sm w-full text-center space-y-4 shadow-2xl"
              >
                <div className="w-14 h-14 rounded-full bg-amber-950/60 text-amber-400 border border-amber-500/20 flex items-center justify-center mx-auto text-xl">
                  {getCategoryIcon(confirmReward.iconName)}
                </div>
                <div className="space-y-1.5">
                  <h4 className="font-extrabold text-white text-lg">Konfirmasi Penukaran</h4>
                  <p className="text-slate-300 text-xs leading-relaxed">
                    Apakah Anda yakin ingin menukarkan <b className="text-amber-300">{confirmReward.name}</b> seharga <b className="text-amber-400">{confirmReward.price.toLocaleString('id-ID')} Poin</b>?
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-3 rounded-lg text-xs space-y-1">
                  <div className="flex justify-between text-slate-400">
                    <span>Sisa Koin Anda saat ini:</span>
                    <span className="font-mono font-bold text-white">{points.toLocaleString('id-ID')} pts</span>
                  </div>
                  <div className="flex justify-between text-slate-400 border-t border-slate-800/85 pt-1 mt-1">
                    <span>Sisa Koin setelah tukar:</span>
                    <span className="font-mono font-bold text-amber-400">{(points - confirmReward.price).toLocaleString('id-ID')} pts</span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => { setConfirmReward(null); triggerAudio('error'); }}
                    className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-bold rounded-lg transition-all"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleExecuteClaim}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-extrabold rounded-lg transition-all shadow-md active:scale-95 shadow-emerald-500/5"
                  >
                    Ya, Tukarkan!
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* --- TOKOPEDIA SUCCESS CLAIM MODAL --- */}
        <AnimatePresence>
          {successClaim && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <motion.div 
                initial={{ scale: 0.95, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 15 }}
                className="bg-[#0b101f] border border-emerald-500/30 p-6 rounded-2xl max-w-md w-full text-center space-y-5 shadow-2xl relative"
              >
                {/* Close Button top-right */}
                <button 
                  onClick={() => setSuccessClaim(null)}
                  className="absolute right-4 top-4 text-slate-500 hover:text-slate-300"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="w-16 h-16 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto text-3xl animate-bounce">
                  🎉
                </div>
                <div className="space-y-1.5">
                  <h4 className="font-extrabold text-white text-xl">Penukaran Berhasil!</h4>
                  <p className="text-slate-300 text-xs leading-relaxed">
                    Selamat! Anda berhasil menukarkan poin dengan produk <b>{successClaim.itemName}</b>.
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-2">
                  <span className="text-[10px] text-slate-400 font-bold tracking-widest block uppercase">SALIN KODE VOUCHER ANDA:</span>
                  <div className="flex items-center justify-between bg-slate-950 px-3 py-2 rounded-lg border border-slate-800">
                    <span className="font-mono text-sm tracking-wider font-extrabold text-amber-400 select-all">
                      {successClaim.voucherCode}
                    </span>
                    <button
                      onClick={() => copyToClipboard(successClaim.voucherCode, 'success')}
                      className="p-1 px-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-[10px] rounded flex items-center gap-1 transition"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Salin</span>
                    </button>
                  </div>
                </div>

                {/* Claim Guide instruction representation */}
                <div className="text-left text-xs text-slate-400 space-y-2.5 bg-slate-950 p-4 rounded-xl border border-slate-900/60">
                  <div className="font-bold text-slate-200 flex items-center gap-1">
                    <Info className="w-3.5 h-3.5 text-emerald-400" />
                    Instruksi Klaim Hadiah:
                  </div>
                  <ol className="list-decimal list-inside space-y-2 pl-1 leading-relaxed text-[11px]">
                    <li>Salin kode voucher yang tertera di atas.</li>
                    <li>
                      {successClaim.category === 'voucher' && "Konfirmasikan kode ini ke Customer Service Tokopedia/Gopay melalui nomor Whatsapp terdaftar Anda."}
                      {successClaim.category === 'jersey' && "Buka form konfirmasi alamat pengiriman original jersey melalui tombol Claim Center, lalu input kode voucher untuk kado barang fisik."}
                      {successClaim.category === 'gear' && "Masukkan kode ini di kolom checkout e-commerce partner untuk memesan Gear gaming & Bola original secara gratis."}
                      {successClaim.category === 'food' && "Tunjukkan kode ini ke kasir outlet Kopi Kenangan / GrabFood merchant terdekat saat proses checkout menu."}
                    </li>
                    <li>Sisa koin Anda telah didebit otomatis aman di klasemen.</li>
                  </ol>
                </div>

                <button
                  onClick={() => setSuccessClaim(null)}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-lg transition-all"
                >
                  Selesai & Tutup
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* --- HOW TO PLAY INFORMATION MODAL --- */}
        <AnimatePresence>
          {showHowToPlay && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <motion.div 
                initial={{ scale: 0.95, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 15 }}
                className="bg-[#0b101f] border border-slate-800 p-6 rounded-2xl max-w-md w-full space-y-5 shadow-2xl relative"
              >
                {/* Close btn */}
                <button 
                  onClick={() => setShowHowToPlay(false)}
                  className="absolute right-4 top-4 text-slate-500 hover:text-slate-300"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                  <div className="p-2 bg-emerald-600/20 text-emerald-400 rounded-lg">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-white text-lg text-left">Cara Kerja & Aturan Tebak</h3>
                    <p className="text-[10px] text-slate-400">Ikuti aturan main piala dunia untuk memenangkan koin berlimpah!</p>
                  </div>
                </div>

                <div className="space-y-4 text-left text-xs text-slate-300 max-h-[350px] overflow-y-auto leading-relaxed">
                  
                  <div className="space-y-1.5">
                    <h5 className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                      1. Masukkan Skor Prediksi Anda
                    </h5>
                    <p className="pl-4 text-slate-400 text-[11px]">
                      Temukan pertandingan kualifikasi grup aktif piala dunia di tab utama. Masukkan angka prediksi skor tim kandang & tandang yang menurut Anda krusial lalu klik tombol menyimpan.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <h5 className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                      2. Simulasikan Pertandingan untuk Menguji
                    </h5>
                    <p className="pl-4 text-slate-400 text-[11px]">
                      Setelah menyimpan tebakan laga, tombol simulasikan akan aktif! Buka konsol simulasi pertandingan untuk menyaksikan babak 90 menit (versi kilat) secara langsung lengkap dengan laporan kemelut & gol lapangan.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <h5 className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                      3. Ambil Koin Akurasi Tebakan
                    </h5>
                    <div className="pl-4 text-slate-400 text-[11px] space-y-1">
                      <p>Wasit membunyikan peluit akhir untuk menentukan poin akumulasi:</p>
                      <ul className="list-disc list-inside space-y-1 pl-1 font-mono text-emerald-300">
                        <li><b>Tebak Hasil Akhir Tepat (Home/Draw/Away):</b> +100 koin</li>
                        <li><b>Akurasi Skor Tepat Persis (Exact Score Match):</b> +300 koin bonus</li>
                        <li>Tebakan meleset: tidak ada pengurangan koin bawaan.</li>
                      </ul>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h5 className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                      4. Tukarkan Hadiah Langsung secara Instan
                    </h5>
                    <p className="pl-4 text-slate-400 text-[11px]">
                      Buka Toko Penukaran Hadiah untuk mencari barang impian Anda. Tekan "Tukarkan" dan masukkan pesanan. Salin kode voucher unik yang digenerate untuk dinikmati dalam proses pembebasan klaim merchant Anda.
                    </p>
                  </div>

                </div>

                <button
                  onClick={() => setShowHowToPlay(false)}
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-white font-bold text-xs rounded-lg transition-all"
                >
                  Saya Mengerti, Mulai Tebakan!
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </main>

      {/* --- INAPP FLOATING TOASTS / ALERTS --- */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-[#121c33] border border-slate-800 p-4 rounded-xl shadow-2xl flex items-center gap-3"
          >
            <div className={`p-2 rounded-lg shrink-0 ${
              toast.type === 'success' 
                ? 'bg-emerald-950 text-emerald-400' 
                : toast.type === 'error'
                ? 'bg-rose-950 text-rose-400'
                : 'bg-indigo-950 text-indigo-400'
            }`}>
              {toast.type === 'success' ? <Check className="w-5 h-5" /> : toast.type === 'error' ? <AlertTriangle className="w-5 h-5" /> : <Info className="w-5 h-5" />}
            </div>
            <div className="text-left">
              <span className="block text-slate-100 font-bold text-xs">Pemberitahuan Sistem</span>
              <p className="text-slate-400 text-[11px] leading-relaxed -mt-0.5">{toast.message}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- FOOTER BRUTALIST SIGNATURE --- */}
      <footer className="bg-slate-950 border-t border-slate-900 py-6 text-center text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2">
          <p className="flex items-center justify-center gap-1.5 font-bold text-slate-400">
            ★ Tebak Skor World Cup & Rewards Shop - Powered by Antigravity Model AI ★
          </p>
          <p className="text-[10px]">Aplikasi ini dirancang menggunakan React dan Tailwind CSS untuk mensimulasikan kegembiraan Piala Dunia 2026 secara interaktif.</p>
        </div>
      </footer>

    </div>
  );
}

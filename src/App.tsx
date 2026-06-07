import { useState, useMemo, useEffect, FormEvent, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MapPin, 
  Trash2, 
  Sparkles, 
  Award, 
  Map as MapIcon, 
  BookOpen, 
  CheckCircle2, 
  X,
  ChevronRight,
  Star,
  Music,
  Video,
  Play
} from 'lucide-react';
import { SCENIC_DB, HISTORIC_CITIES, CITY_COORDS, CITY_DETAILS, ScenicSpot, Quiz, CITY_VIDEOS } from './data/travelData';

const HISTORIC_CITIES_DETAILS: Record<string, string> = {
  "亳州": "国家历史文化名城",
  "淮南": "国家历史文化名城：寿县",
  "安庆": "国家历史文化名城：安庆市，桐城市",
  "宣城": "国家历史文化名城：绩溪县",
  "黄山": "国家历史文化名城：歙县，黟县"
};

const CITY_COVERS: Record<string, string> = {
  "宿州": "https://i2.hdslb.com/bfs/archive/90283ca388d78d0070db3e1f9f9cf6f8351dc862.png",
  "淮北": "https://i2.hdslb.com/bfs/archive/51d7f850689fcf1327bac15dd29b24a691507b07.jpg",
  "蚌埠": "https://i2.hdslb.com/bfs/archive/7ffac0f6ebf194ec7dad9728bc260a87651aa3a4.jpg",
  "阜阳": "https://i1.hdslb.com/bfs/archive/846aee6b0b62975152a0dabd3b04542f96a498e6.jpg",
  "淮南": "https://i1.hdslb.com/bfs/archive/29e17fc6c479efdd71525dd6a3869f65134f65bb.jpg",
  "亳州": "https://i0.hdslb.com/bfs/archive/f51e1eb661fb85f5152c268c9aeb0e06b817b904.jpg",
  "合肥": "https://i1.hdslb.com/bfs/archive/7cf5307b736d66fccbd169deaa7e1acbb16338cc.jpg",
  "六安": "https://i2.hdslb.com/bfs/archive/2ed41629140a6421869e3c65798bb01eb3e62c30.jpg",
  "滁州": "https://i1.hdslb.com/bfs/archive/0f38068acc4281832fd8e9b4a9c1122d6db80c3f.jpg",
  "安庆": "https://i1.hdslb.com/bfs/archive/f513efb8b5bcc6295931e752377989b9969e9666.png",
  "黄山": "https://i0.hdslb.com/bfs/archive/b5f8cd1474f4276b4b2db94acb72f2bf56ab7945.jpg",
  "芜湖": "https://i2.hdslb.com/bfs/archive/b1b8a0ab764526e96c141631f4abd510dc00aaa9.jpg",
  "马鞍山": "https://i2.hdslb.com/bfs/archive/718f200c0814ed241329a1cfefbdf9b1afd03a2f.png",
  "铜陵": "https://i1.hdslb.com/bfs/archive/d59f5837235f15471b9f35fd52111a8898573cd1.png",
  "宣城": "https://i0.hdslb.com/bfs/archive/a6479a6a5f9f6ee9e13e21184f46283d22af193f.png",
  "池州": "https://i2.hdslb.com/bfs/archive/26049e2d647bd28d616a45e38342a3ab9888dd5d.png",
};

// Generates exactly 20 active quizzes for the session:
// - Picks 1 scenic spot representing each of the 16 cities to guarantee coverage
// - Selects remaining 4 spots randomly from all unused spots with quizzes
// - Assigns exactly 1 randomly pre-selected quiz to spot.quiz, setting others to undefined
function generateSessionDB(): Record<string, ScenicSpot[]> {
  const newDb: Record<string, ScenicSpot[]> = {};
  const activeSpots: { cityName: string; index: number; spot: ScenicSpot }[] = [];
  const allAvailableSpots: { cityName: string; index: number; spot: ScenicSpot }[] = [];

  for (const city of Object.keys(SCENIC_DB)) {
    newDb[city] = SCENIC_DB[city].map(s => ({
      ...s,
      city: city,
      quizzes: [...s.quizzes],
      quiz: undefined
    }));

    newDb[city].forEach((spot, idx) => {
      if (spot.quizzes && spot.quizzes.length > 0) {
        allAvailableSpots.push({ cityName: city, index: idx, spot });
      }
    });
  }

  // 1. Pick 1 spot from each city to guarantee coverage
  // MUST NOT be quizOnly to guarantee at least one spot can be BOTH quiz-tested and added to route!
  for (const city of Object.keys(SCENIC_DB)) {
    const citySpotsJoinable = allAvailableSpots.filter(item => item.cityName === city && !item.spot.quizOnly);
    if (citySpotsJoinable.length > 0) {
      const selectedItem = citySpotsJoinable[Math.floor(Math.random() * citySpotsJoinable.length)];
      activeSpots.push(selectedItem);
    } else {
      const citySpotsAll = allAvailableSpots.filter(item => item.cityName === city);
      if (citySpotsAll.length > 0) {
        const selectedItem = citySpotsAll[Math.floor(Math.random() * citySpotsAll.length)];
        activeSpots.push(selectedItem);
      }
    }
  }

  // 2. Select 4 more spots from the remaining pool, ensuring no city gets more than 2 spots total
  const remainingPool = allAvailableSpots.filter(item => 
    !activeSpots.some(chosen => chosen.cityName === item.cityName && chosen.index === item.index)
  );

  const shuffledRemaining = [...remainingPool].sort(() => Math.random() - 0.5);
  const extraCount = 4;
  let added = 0;
  const extraCities = new Set<string>();
  
  for (const item of shuffledRemaining) {
    if (added >= extraCount) break;
    if (!extraCities.has(item.cityName)) {
      activeSpots.push(item);
      extraCities.add(item.cityName);
      added++;
    }
  }

  // 3. Populate 1 random quiz for active spots, leaving other spots' quiz empty (exempt)
  activeSpots.forEach(item => {
    const spotInNewDb = newDb[item.cityName][item.index];
    if (spotInNewDb.quizzes.length > 0) {
      spotInNewDb.quiz = spotInNewDb.quizzes[Math.floor(Math.random() * spotInNewDb.quizzes.length)];
    }
  });

  return newDb;
}

export default function App() {
  const [userName, setUserName] = useState<string>("");
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [tempName, setTempName] = useState<string>("");
  const [showLogoutMenu, setShowLogoutMenu] = useState<boolean>(false);

  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [openVideoCity, setOpenVideoCity] = useState<string | null>(null);
  const [myRoute, setMyRoute] = useState<ScenicSpot[]>([]);
  const [quizTarget, setQuizTarget] = useState<ScenicSpot | null>(null);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number | null>(null);
  const [isQuizSubmitted, setIsQuizSubmitted] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<{ correct: boolean; msg: string } | null>(null);
  const [showScore, setShowScore] = useState(false);

  // Active session database storing 20 randomized questions for this login
  const [activeDB, setActiveDB] = useState<Record<string, ScenicSpot[]>>(() => generateSessionDB());

  // Quiz Performance Tracking
  const [attemptedQuizzes, setAttemptedQuizzes] = useState<Record<string, boolean>>({});
  const [quizScore, setQuizScore] = useState(0);
  const [showFinalReport, setShowFinalReport] = useState(false);

  const answeredCount = Object.keys(attemptedQuizzes).length;

  // Background Music
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Welcome Media Effect (Gif & audio synchronization)
  const [showWelcome, setShowWelcome] = useState<boolean>(false);
  const [welcomeAudioFinished, setWelcomeAudioFinished] = useState<boolean>(false);
  const welcomeAudioRef = useRef<HTMLAudioElement | null>(null);
  const wasMusicPlayingBeforeWelcomeRef = useRef<boolean>(false);
  const welcomeHasStartedRef = useRef<boolean>(false);

  // Goodbye Media Effect (Gif & audio synchronization based on score)
  const [showGoodbye, setShowGoodbye] = useState<boolean>(false);
  const [goodbyeAudioFinished, setGoodbyeAudioFinished] = useState<boolean>(true);
  const [goodbyeGif, setGoodbyeGif] = useState<string>("/sad.gif");
  const goodbyeAudioRef = useRef<HTMLAudioElement | null>(null);
  const wasMusicPlayingBeforeGoodbyeRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isLoggedIn) {
      if (welcomeHasStartedRef.current) return;
      welcomeHasStartedRef.current = true;
      setWelcomeAudioFinished(false);
      const audio = new Audio('/welcome.mp3');
      audio.loop = false;
      welcomeAudioRef.current = audio;

      // Pause bgmusic of app when welcome plays
      if (audioRef.current) {
        audioRef.current.pause();
        setIsMusicPlaying(false);
      }

      const handleEnded = () => {
        setWelcomeAudioFinished(true);
        if (audioRef.current) {
          audioRef.current.play()
            .then(() => setIsMusicPlaying(true))
            .catch((err) => console.log("Bgmusic autoplay blocked after welcome ended:", err));
        }
      };

      const handleError = () => {
        setWelcomeAudioFinished(true);
      };

      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('error', handleError);

      const tryPlay = () => {
        if (audio.paused && !welcomeAudioFinished) {
          audio.play().catch(err => console.log("Blocked:", err));
        }
      };

      audio.play().catch(() => {
        document.addEventListener('click', tryPlay, { once: true });
        document.addEventListener('keydown', tryPlay, { once: true });
      });

      return () => {
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', handleError);
        document.removeEventListener('click', tryPlay);
        document.removeEventListener('keydown', tryPlay);
        audio.pause();
        welcomeAudioRef.current = null;
        welcomeHasStartedRef.current = false;
      };
    } else {
      setWelcomeAudioFinished(true);
      welcomeHasStartedRef.current = false;
    }
  }, [isLoggedIn]);

  // Handle cleanup for goodbye audio
  useEffect(() => {
    return () => {
      if (goodbyeAudioRef.current) {
        goodbyeAudioRef.current.pause();
        goodbyeAudioRef.current = null;
      }
    };
  }, []);

  const triggerGoodbyeEffect = () => {
    // 1. Calculate the final total score
    const totalScore = (quizScore * 5) + (showScore ? scoreData.total : 0);
    
    // 2. Determine corresponding gif path based on the score constraints
    let selectedGif = "/sad.gif";
    if (totalScore >= 180) {
      selectedGif = "/good.gif";
    } else if (totalScore >= 140) {
      selectedGif = "/soso.gif";
    } else {
      selectedGif = "/sad.gif";
    }
    setGoodbyeGif(selectedGif);

    // 3. Pause welcome audio if still active
    if (welcomeAudioRef.current) {
      welcomeAudioRef.current.pause();
    }
    setShowWelcome(false);

    // 4. Pause main background music if playing and flag to resume later
    if (audioRef.current && isMusicPlaying) {
      audioRef.current.pause();
      wasMusicPlayingBeforeGoodbyeRef.current = true;
    } else {
      wasMusicPlayingBeforeGoodbyeRef.current = false;
    }

    // 5. Instantiate and play the end/goodbye audio cue
    if (goodbyeAudioRef.current) {
      goodbyeAudioRef.current.pause();
    }

    setGoodbyeAudioFinished(false);

    const audio = new Audio('/goodbye.mp3');
    audio.loop = false;
    goodbyeAudioRef.current = audio;
    
    setShowGoodbye(true);

    const handleGoodbyeEnded = () => {
      setShowGoodbye(false);
      setGoodbyeAudioFinished(true);
      // Restart background music if it was active previously
      if (wasMusicPlayingBeforeGoodbyeRef.current && audioRef.current) {
        audioRef.current.play()
          .then(() => {
            setIsMusicPlaying(true);
          })
          .catch((err) => console.log("Failed to resume background music after goodbye:", err));
      }
    };

    const handleGoodbyeError = () => {
      setShowGoodbye(false);
      setGoodbyeAudioFinished(true);
      if (wasMusicPlayingBeforeGoodbyeRef.current && audioRef.current) {
        audioRef.current.play()
          .then(() => {
            setIsMusicPlaying(true);
          })
          .catch((err) => console.log("Failed to resume background music after goodbye/error:", err));
      }
    };

    audio.addEventListener('ended', handleGoodbyeEnded);
    audio.addEventListener('error', handleGoodbyeError);

    audio.play()
      .then(() => {
        // Playback started
      })
      .catch((err) => {
        console.log("Goodbye audio play blocked or failed:", err);
        setGoodbyeAudioFinished(true);
      });
  };

  useEffect(() => {
    const audio = new Audio('/bgmusic.mp3');
    audio.loop = true;
    audioRef.current = audio;

    if (isLoggedIn) {
      audio.play().then(() => {
        setIsMusicPlaying(true);
      }).catch(() => {
        console.log("Autoplay blocked. Waiting for interaction.");
      });
    }

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, [isLoggedIn]);

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (isMusicPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(() => {});
    }
    setIsMusicPlaying(!isMusicPlaying);
  };

  const [headerBg, setHeaderBg] = useState<string>("");

  const pickRandomBg = () => {
    const bgNum = Math.floor(Math.random() * 6) + 1;
    return `/bg-0${bgNum}.png`;
  };

  useEffect(() => {
    setHeaderBg(pickRandomBg());
  }, []);

  // Cap total quiz challenge pool strictly at 20 questions
  const totalQuizzesAvailable = 20;

  const MAX_STOPS = 5;

  // Evaluation Logic
  const scoreData = useMemo(() => {
    if (myRoute.length !== 5) {
      return {
        isComplete: false,
        total: 0,
        stars: "",
        comment: "",
        suggestion: "",
        diversityScore: 0,
        smoothnessScore: 0,
        cultureScore: 0,
        msg: `📌 当前已选 ${myRoute.length}/5 个景区，集满5个后系统将进行专业评价 🌟`
      };
    }

    // 1. 景观多元度评分（满分35分）
    const typeSet = new Set(myRoute.map(s => {
      if (s.type.includes("自然")) return "自然山水";
      if (s.type.includes("古村")) return "古村古镇";
      if (s.type.includes("人文")) return "人文古迹";
      if (s.type.includes("宗教")) return "宗教文化";
      if (s.type.includes("现代")) return "现代游乐";
      return "其他";
    }));
    const diversityScore = Math.min(35, typeSet.size * 7);

    // 2. 路线顺畅度评分（满分40分）基于城市位置
    let smoothnessScore = 30;
    const cityNames = myRoute.map(s => s.city || "");
    const uniqueCities = [...new Set(cityNames.filter(c => c !== ""))];
    if (uniqueCities.length === cityNames.length) smoothnessScore = 38;
    else if (uniqueCities.length >= 3) smoothnessScore = 32;
    else smoothnessScore = 25;

    // 3. 文化融合度评分（满分25分）
    let cultureScore = 10;
    if (myRoute.some(s => s.worldHeritage)) cultureScore += 8;
    if (myRoute.some(s => s.person && s.person !== "——")) cultureScore += 4;
    if (myRoute.some(s => s.poem && s.poem !== "——")) cultureScore += 3;
    const finalCultureScore = Math.min(25, cultureScore);

    const total = Math.min(100, Math.max(0, diversityScore + smoothnessScore + finalCultureScore));

    // 根据总分确定星级和评语
    let stars = "", comment = "", suggestion = "";

    if (total >= 95) {
      stars = "⭐⭐⭐⭐⭐";
      comment = "🎉 太出色了！你的路线设计堪称“徽州金牌导游”级别。从自然山水到人文古迹，从古村古镇到宗教文化，多元景观搭配恰到好处。城市衔接丝滑顺畅，文化元素融入锦上添花。";
      suggestion = "✨ 改进建议：1. 加入1-2处小众秘境（如牯牛降、大通古镇）；2. 设计一份“徽州文化手账”；3. 考虑季节因素推荐最佳游览时间。";
    } else if (total >= 90) {
      stars = "⭐⭐⭐⭐½";
      comment = "🏆 非常优秀！景观类型丰富，整体流畅度高。你对安徽旅游地理有较深的理解，世界遗产、名人典故运用到位。";
      suggestion = "✨ 改进建议：1. 检查是否有大跨度折返，尝试调整为顺路顺序；2. 如缺少宗教或现代游乐类，可替换一个；3. 为每个景区标注预计游览时长。";
    } else if (total >= 80) {
      stars = "⭐⭐⭐⭐";
      comment = "👍 做得很不错！景观多样性较好，能感受到安徽“北平原、中丘陵、南山区”的地貌变化。文化元素的融入也有亮点。";
      suggestion = "✨ 改进建议：1. 按地理顺序排列景点；2. 如选了3个以上古村镇，替换1个为自然山水或宗教文化；3. 为每个景点准备一句相关古诗词。";
    } else if (total >= 75) {
      stars = "⭐⭐⭐½";
      comment = "📚 还不错哦！你已掌握旅游路线设计的基本方法。不过景观类型有时较单一，或城市跨度较大。";
      suggestion = "✨ 改进建议：1. 参考经典五日游线路；2. 使用“三三三原则”（自然+人文+特色各占1/3）；3. 检查是否有回头路。";
    } else if (total >= 65) {
      stars = "⭐⭐⭐";
      comment = "🌱 有潜力！你能够独立选择5个景区并组合成路线，这本身就是学习的过程。目前景观类型比较集中或顺序不太合理。";
      suggestion = "✨ 改进建议：对照清单检查——是否有至少3种类型？是否按南北顺序排列？是否包含世界遗产或非遗？";
    } else if (total >= 55) {
      stars = "⭐⭐½";
      comment = "💪 已经开始尝试了，这是最重要的第一步！建议对照改进建议调整一下，你会看到明显的变化。";
      suggestion = "✨ 改进建议：先选1个核心景区，再在周边选2-3个景点，最后补1-2个不同类型景点。示例：黄山→宏村→屯溪老街→九华山→方特。";
    } else if (total >= 45) {
      stars = "⭐⭐";
      comment = "📖 没关系，每个人都是从零开始的。你对安徽旅游资源有了初步了解，但设计原则还未完全掌握。";
      suggestion = "✨ 改进建议：学习“多样性原则+顺路原则+节奏原则”。推荐新手组合：黄山+宏村+屯溪老街+歙县古城+新安江。";
    } else if (total >= 35) {
      stars = "⭐½";
      comment = "🎯 勇敢地完成了第一次路线设计，这本身就是一种学习态度！建议从“模仿”开始。";
      suggestion = "✨ 改进建议：先复制示范路线（合肥→方特→敬亭山→黄山→宏村→屯溪老街），理解后再替换1个景点。";
    } else {
      stars = "⭐";
      comment = "✅ 完成了就是胜利！你勇敢地迈出了第一步。目前可能还在摸索阶段，没关系。";
      suggestion = "✨ 改进建议：1. 先认地图，记住16个地市位置；2. 再记每个城市的1-2个景点；3. 先尝试设计“3日游”；4. 邀请同学一起讨论。最简单入门：合肥→芜湖方特→黄山→宏村。";
    }

    return {
      isComplete: true,
      total,
      stars,
      comment,
      suggestion,
      diversityScore,
      smoothnessScore,
      cultureScore: finalCultureScore
    };
  }, [myRoute]);

  const addToRoute = (spot: ScenicSpot) => {
    if (showScore) return; // Permanently locked once scored
    if (myRoute.length >= MAX_STOPS) {
      alert("路线已满，最多规划 5 天行程哦！");
      return;
    }
    if (myRoute.some(s => s.name === spot.name)) return;
    setMyRoute([...myRoute, spot]);
  };

  const removeFromRoute = (index: number) => {
    if (showScore) return; // Permanently locked once scored
    setMyRoute(myRoute.filter((_, i) => i !== index));
  };

  const clearRoute = () => {
    if (showScore) return; // Permanently locked once scored
    setMyRoute([]);
  };

  const submitQuiz = () => {
    if (quizTarget && selectedOptionIdx !== null && quizTarget.quiz) {
      const isCorrect = selectedOptionIdx === quizTarget.quiz.ans;
      if (isCorrect) setQuizScore(prev => prev + 1);
      
      setQuizFeedback({
        correct: isCorrect,
        msg: isCorrect 
          ? "✅ 答对了！您对安徽文化很有研究。" 
          : `❌ 遗憾，正确答案是：${String.fromCharCode(65 + quizTarget.quiz.ans)}. ${quizTarget.quiz.opts[quizTarget.quiz.ans]}`
      });
      setAttemptedQuizzes(prev => ({ ...prev, [quizTarget.name]: true }));
      setIsQuizSubmitted(true);
    }
  };

  const closeQuiz = () => {
    setQuizTarget(null);
    setQuizFeedback(null);
    setSelectedOptionIdx(null);
    setIsQuizSubmitted(false);
  };

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    if (tempName.trim()) {
      setUserName(tempName.trim());
      setIsLoggedIn(true);
      setHeaderBg(pickRandomBg());
      setQuizScore(0);
      setAttemptedQuizzes({});
      setMyRoute([]);
      setShowScore(false);
      setShowFinalReport(false);
      setSelectedCity(null);
      setActiveDB(generateSessionDB()); // Fresh randomized set of 20 questions on re-login
      
      // Stop anything lingering
      if (goodbyeAudioRef.current) {
        goodbyeAudioRef.current.pause();
      }
      setShowGoodbye(false);

      if (audioRef.current && !isMusicPlaying) {
        audioRef.current.play().then(() => setIsMusicPlaying(true));
      }
    }
  };

  const handleLogout = () => {
    setUserName("");
    setIsLoggedIn(false);
    setTempName("");
    setMyRoute([]);
    setQuizScore(0);
    setAttemptedQuizzes({});
    setShowScore(false);
    setShowFinalReport(false);
    setSelectedCity(null);
    setActiveDB(generateSessionDB()); // Warm deck for next user
    welcomeHasStartedRef.current = false;

    // Stop and clean up any ongoing welcome/goodbye audio overlay
    if (welcomeAudioRef.current) {
      welcomeAudioRef.current.pause();
    }
    if (goodbyeAudioRef.current) {
      goodbyeAudioRef.current.pause();
    }
    setShowWelcome(false);
    setShowGoodbye(false);
  };

  return (
    <div className="min-h-screen font-sans text-[#073034] p-0 overflow-x-hidden">
      {/* Login Modal */}
      {!isLoggedIn && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#073034]/80 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full border border-[#a6eddd] overflow-hidden grid grid-cols-1 md:grid-cols-12"
          >
            {/* Left side: Welcome GIF wrapper */}
            <div className="md:col-span-5 bg-[#073034]/5 border-b md:border-b-0 md:border-r border-[#a6eddd]/30 p-8 flex flex-col items-center justify-center relative min-h-[220px]">
              <div className="absolute inset-0 bg-gradient-to-br from-[#2ac8a5]/5 to-transparent pointer-events-none" />
              <img 
                src="/welcome.gif" 
                alt="Welcome Animation" 
                className="w-48 h-48 md:w-64 md:h-64 object-contain drop-shadow-[0_4px_12px_rgba(42,200,165,0.4)]"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* Right side: Login Form */}
            <div className="md:col-span-7 p-8 md:p-12 flex flex-col justify-center">
              <div className="text-center md:text-left mb-8">
                <img 
                  src="/logo1.png" 
                  alt="Login Icon"
                  className="w-24 h-24 mx-auto md:mx-0 mb-4 object-contain"
                />
                <h2 className="text-3xl font-calligraphy text-[#073034]">欢迎来到徽学智行</h2>
                <p className="text-sm text-[#073034]/70 mt-2 font-medium">请先输入您的姓名，开启设计之旅</p>
              </div>
              <form onSubmit={handleLogin} className="space-y-6">
                <input 
                  type="text" 
                  required
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  placeholder="您的姓名"
                  className="w-full px-6 py-4 rounded-lg bg-[#073034]/5 border border-[#a6eddd] focus:ring-2 focus:ring-[#2ac8a5] text-[#073034] outline-none transition-all text-center text-lg font-bold"
                />
                <button 
                  type="submit"
                  disabled={!welcomeAudioFinished || !tempName.trim()}
                  className="w-full py-4 bg-[#2ac8a5] text-[#073034] font-bold rounded-lg hover:bg-[#2ac8a5]/90 transition-all shadow-lg hover:shadow-[#2ac8a5]/30 disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none disabled:cursor-not-allowed"
                >
                  确定
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      )}

      <div className="w-full mx-auto bg-white shadow-none flex flex-col min-h-screen">
        {/* Header */}
        <header 
          className="p-6 md:p-10 text-white relative overflow-hidden bg-[#073034] min-h-[200px] flex items-center border-b border-[#a6eddd]/20"
          style={{
            backgroundImage: `url('${headerBg}')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat'
          }}
        >
          <div className="absolute inset-0 bg-[#073034]/60 backdrop-blur-[1px]" />
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10 w-full flex flex-col md:flex-row justify-between items-start gap-6"
          >
            <div className="flex-grow">
              <h1 className="flex items-center gap-4 flex-wrap">
                <span className="text-4xl md:text-6xl font-calligraphy text-white">游皖揽胜 · 徽学智行</span>
                <span className="text-xs md:text-sm font-sans bg-[#2ac8a5]/20 backdrop-blur-md border border-[#2ac8a5]/30 px-4 py-1 rounded-full font-normal text-white">
                  版图认知 · 知识答题 · 路线设计 · 地市研学
                </span>
              </h1>
              <div className="flex items-center gap-6">
                <p className="mt-4 text-white/90 max-w-2xl leading-relaxed font-sans">
                  探寻江淮文化，智行秀美安徽，争做金牌路线设计师！
                </p>
                
                <div className="relative group mt-4 shrink-0">
                  <button 
                    onClick={toggleMusic}
                    style={{ animation: isMusicPlaying ? 'spin 10s linear infinite' : 'none' }}
                    className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg border-2 origin-center transition-all ${
                      isMusicPlaying 
                        ? 'bg-[#2ac8a5] border-[#a6eddd] text-[#073034]' 
                        : 'bg-white/10 border-white/20 text-white/60'
                    }`}
                  >
                    <Music className="w-6 h-6" />
                  </button>
                  
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 px-3 py-1 bg-[#073034]/95 border border-[#a6eddd]/30 backdrop-blur text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
                    音乐：《水调歌头 · 但愿人长久》
                  </div>
                </div>
              </div>
            </div>
            
            <div className="relative shrink-0 self-end md:self-start flex items-center lg:gap-4">
              <div className="relative shrink-0">
                <button 
                  onClick={() => setShowLogoutMenu(!showLogoutMenu)}
                  className="bg-white/10 backdrop-blur px-6 py-3 rounded-lg border border-white/20 hover:bg-white/20 transition-all flex flex-col items-end group shrink-0"
                >
                  <p className="text-sm font-bold text-white/90 whitespace-nowrap">你好！{userName}</p>
                  <p className="text-[10px] text-white/60 mt-1 whitespace-nowrap">点击管理账户</p>
                </button>
                
                <AnimatePresence>
                  {showLogoutMenu && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute top-full right-0 mt-2 z-50 bg-white rounded-lg shadow-xl border border-[#a6eddd] overflow-hidden min-w-[120px]"
                    >
                      <button 
                        onClick={() => {
                          handleLogout();
                          setShowLogoutMenu(false);
                        }}
                        className="w-full px-4 py-3 text-sm text-[#8e222b] hover:bg-red-50 transition-colors font-bold flex items-center justify-end gap-2"
                      >
                        <span>退出登录</span>
                        <X className="w-4 h-4" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </header>

        <main className="grid grid-cols-12 flex-grow overflow-hidden w-full">
          
          {/* Map Section */}
          <section className="col-span-5 bg-[#073034]/5 p-4 lg:p-6 flex flex-col border-r border-[#a6eddd]/40">
            <div className="flex items-center gap-2 mb-4 text-[#073034] font-bold text-lg">
              <MapIcon className="w-5 h-5 text-[#2ac8a5]" />
              <span>皖疆览形 · 版图认知</span>
            </div>
            
            <div className="bg-white rounded-lg p-4 shadow-sm border border-[#a6eddd]/60 relative flex-grow flex flex-col justify-start pt-2 items-center">
              <svg viewBox="0 0 560 650" className="w-full max-h-[640px] drop-shadow-xl overflow-visible xl:-translate-x-6">
                <image 
                  href="/map.png" 
                  width="560" 
                  height="650"
                  className="rounded-lg overlay-map-img"
                  preserveAspectRatio="xMidYMid slice"
                  opacity="0.95"
                />
                
                {CITY_COORDS.map((city) => (
                  <g key={city.name} className="cursor-pointer group" onClick={() => setSelectedCity(city.name)}>
                    {/* Interaction Hit Area */}
                    <circle cx={city.x} cy={city.y} r={24} className="fill-transparent pointer-events-auto" />
                    
                    {/* Cancel map markers, replace with styled text at coords */}
                    <text 
                      x={city.x} 
                      y={city.y} 
                      textAnchor="middle" 
                      dominantBaseline="central"
                      className="text-xs sm:text-sm md:text-[15px] font-black pointer-events-none select-none transition-all"
                      style={
                        selectedCity === city.name
                          ? {
                              fill: "#8e222b",
                              stroke: "#ffffff",
                              strokeWidth: "3.5px",
                              paintOrder: "stroke",
                              fontSize: "17px",
                              fontWeight: "900",
                            }
                          : city.role === "capital" || city.name === "合肥"
                          ? {
                              fill: "#b2f10c",
                              stroke: "#125a68",
                              strokeWidth: "3.5px",
                              paintOrder: "stroke",
                              fontWeight: "900",
                              fontSize: "18px",
                            }
                          : city.role === "historic"
                          ? {
                              fill: "#c2b7ef",
                              stroke: "#815ace",
                              strokeWidth: "3px",
                              paintOrder: "stroke",
                            }
                          : {
                              fill: "#2ac8a5",
                              stroke: "#2a7d80",
                              strokeWidth: "3px",
                              paintOrder: "stroke",
                            }
                      }
                    >
                      {city.name}
                    </text>
                  </g>
                ))}
              </svg>

              <div className="mt-6 w-full max-w-sm">
                {/* Map Legend */}
                <div className="flex flex-wrap justify-center gap-x-6 gap-y-3 p-4 bg-[#a6eddd]/15 rounded-xl border border-[#a6eddd]/50">
                  <div className="flex items-center gap-2">
                    <div className="w-3.5 h-3.5 rounded-full bg-[#b2f10c] border-[2px] border-[#125a68]"></div>
                    <span className="text-xs font-bold text-[#073034]">省会</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3.5 h-3.5 rounded-full bg-[#c2b7ef] border-[2px] border-[#815ace]"></div>
                    <span className="text-xs font-bold text-[#073034]">国家历史文化名城</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3.5 h-3.5 rounded-full bg-[#2ac8a5] border-[2px] border-[#2a7d80]"></div>
                    <span className="text-xs font-bold text-[#073034]">其他城市</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3.5 h-3.5 rounded-full bg-[#8e222b] border-[2px] border-white shadow-sm"></div>
                    <span className="text-xs font-bold text-[#073034]">当前选中</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Details & Routes Section */}
          <section className="col-span-7 bg-[#073034]/5 p-4 lg:p-6 flex flex-col overflow-y-auto">
            
            {/* Header outside */}
            <div className="flex items-center gap-2 mb-4 text-[#073034] font-bold text-lg">
              <BookOpen className="w-5 h-5 text-[#2ac8a5]" />
              <span>地市研学 · 知识答题</span>
            </div>

            {/* Scenic Details & Quiz Area */}
            <div className="p-5 lg:p-6 bg-white border border-[#a6eddd]/60 rounded-2xl shadow-sm mb-6">
              {selectedCity ? (
                <>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch mb-6">
                    {/* Left block with vertical green bar containing Name, Badge, and Description card */}
                    <div className="lg:col-span-7 flex flex-col justify-between gap-3 border-l-[5px] border-[#2ac8a5] pl-5 py-0.5">
                      <div className="flex items-center gap-3 min-h-[36px]">
                        <h2 className="text-3xl font-extrabold text-[#073034] tracking-tight">{selectedCity}</h2>
                        {HISTORIC_CITIES_DETAILS[selectedCity] && (
                          <span className="inline-block px-3 py-1 bg-[#b7a2f1]/20 text-[#073034] text-[11px] font-bold rounded-full uppercase tracking-widest whitespace-nowrap">
                            {HISTORIC_CITIES_DETAILS[selectedCity]}
                          </span>
                        )}
                      </div>
                      
                      {/* Elegant City Introduction Block */}
                      <div className="bg-[#2ac8a5]/5 p-4 rounded-xl border border-[#2ac8a5]/15 flex-grow flex items-center">
                        <p className="text-sm text-[#073034] leading-relaxed font-sans line-clamp-5">
                          {CITY_DETAILS[selectedCity]?.desc}
                        </p>
                      </div>
                    </div>
                    
                    {/* Mini Video Player Card next to Name with Dynamic Bilibili Cover and Green Mask */}
                    {CITY_VIDEOS[selectedCity] && (
                      <div className="lg:col-span-5 flex items-stretch">
                        <button
                          onClick={() => setOpenVideoCity(selectedCity)}
                          className="relative w-full h-full min-h-[180px] lg:min-h-0 rounded-2xl overflow-hidden border-2 border-[#2ac8a5]/40 hover:border-[#2ac8a5] transition-all flex flex-col items-center justify-center bg-[#073034] shadow-lg hover:shadow-[#2ac8a5]/30 hover:scale-[1.01] active:scale-95 cursor-pointer select-none group"
                        >
                          {/* Bilibili Original Cover Image */}
                          {CITY_COVERS[selectedCity] && (
                            <img
                              src={CITY_COVERS[selectedCity]}
                              alt={`${selectedCity} 纪录片封面`} 
                              referrerPolicy="no-referrer"
                              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          )}

                          {/* Semi-transparent Green Mask (Multiply Mode for professional film look) */}
                          <div className="absolute inset-0 bg-[#2ac8a5]/35 mix-blend-multiply transition-opacity duration-300 group-hover:opacity-85 z-10" />

                          {/* Dark vignette to protect typography contrast */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-[#073034]/40 z-10" />
                          
                          {/* Title Banner */}
                          <div className="absolute inset-x-0 bottom-3 text-center pointer-events-none z-20">
                            <span className="text-xs font-bold text-white bg-[#073034]/85 px-3 py-1 rounded shadow-sm border border-[#a6eddd]/10">
                              {CITY_VIDEOS[selectedCity].title.split(' · ')[0]} · 纪录片
                            </span>
                          </div>

                          {/* Pulsing play button using theme accent color #2ac8a5 */}
                          <div className="relative z-20 flex flex-col items-center justify-center gap-2">
                            <div className="w-12 h-12 rounded-full bg-[#2ac8a5] text-[#073034] flex items-center justify-center shadow-xl transition-transform duration-300 group-hover:scale-110">
                              <Play className="w-5 h-5 fill-[#073034] text-[#073034] ml-0.5" />
                            </div>
                            <span className="text-[10px] font-black text-[#a6eddd] tracking-widest uppercase bg-black/60 px-3 py-1 rounded shadow">
                              点击放映
                            </span>
                          </div>
                        </button>
                      </div>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <AnimatePresence mode="popLayout">
                      {(() => {
                        const spotsWithQuiz = activeDB[selectedCity]?.filter(spot => spot.quiz !== undefined) || [];
                        const isSingle = spotsWithQuiz.length === 1;

                        return spotsWithQuiz.map((spot) => {
                          if (isSingle) {
                            return (
                              <motion.div 
                                key={spot.name}
                                layout
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="bg-white p-8 rounded-xl border border-[#a6eddd]/60 shadow-md hover:shadow-xl transition-all flex flex-col hover:border-[#2ac8a5]/80 col-span-1 md:col-span-2"
                              >
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                                  {/* Left part of the card */}
                                  <div className="md:col-span-7 flex flex-col h-full justify-between gap-4">
                                    <div>
                                      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                                        <h3 className="font-extrabold text-2xl text-[#073034] tracking-tight flex items-center gap-2">
                                          {spot.name}
                                          {spot.worldHeritage && <Sparkles className="w-5 h-5 text-[#b7a2f1] shrink-0" />}
                                        </h3>
                                        <span className="text-xs px-3 py-1.5 bg-[#073034]/5 text-[#073034]/75 rounded-full font-bold">
                                          {spot.level} · {spot.type}
                                        </span>
                                      </div>
                                      <p className="text-sm text-[#073034]/80 mb-4 leading-relaxed font-medium">{spot.desc}</p>
                                    </div>
                                    <div className="bg-[#b7a2f1]/10 p-5 rounded-xl border-l-[5px] border-[#b7a2f1] italic text-xs text-[#073034]/90">
                                      📜 {spot.poem}
                                    </div>
                                  </div>
                                  
                                  {/* Right part of the card */}
                                  <div className="md:col-span-12 lg:col-span-5 bg-[#073034]/5 p-6 rounded-xl border border-[#a6eddd]/30 flex flex-col justify-center gap-4">
                                    <button 
                                      disabled={attemptedQuizzes[spot.name] || !spot.quiz || answeredCount >= 20}
                                      onClick={() => setQuizTarget(spot)}
                                      className={`w-full py-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-md ${
                                        attemptedQuizzes[spot.name] 
                                          ? 'bg-[#073034]/5 text-[#073034]/30 cursor-not-allowed border border-[#a6eddd]/40' 
                                          : !spot.quiz 
                                            ? 'bg-[#073034]/5 text-[#073034]/40 border border-[#a6eddd]/20 cursor-not-allowed'
                                            : answeredCount >= 20
                                              ? 'bg-amber-50 text-amber-500 border border-amber-200 cursor-not-allowed'
                                              : 'bg-[#b7a2f1] text-[#073034] hover:bg-[#c2b7ef] shadow-[#b7a2f1]/10 active:scale-95'
                                      }`}
                                    >
                                      <BookOpen className="w-5 h-5" /> 
                                      {attemptedQuizzes[spot.name] 
                                        ? '知识小测已作答' 
                                        : !spot.quiz 
                                          ? '本轮免测' 
                                          : answeredCount >= 20 
                                            ? '测试已达20题上限' 
                                            : '知识小测'}
                                    </button>

                                    {!spot.quizOnly && (
                                      <button 
                                        onClick={() => addToRoute(spot)}
                                        disabled={showScore || myRoute.length >= MAX_STOPS || myRoute.some(s => s.name === spot.name)}
                                        className="w-full py-4 bg-[#2ac8a5] text-[#073034] hover:bg-[#2ac8a5]/90 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-30 shadow-md shadow-[#2ac8a5]/10"
                                      >
                                        <MapPin className="w-5 h-5 text-[#073034]" /> 加入路线
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </motion.div>
                            );
                          }

                          return (
                            <motion.div 
                              key={spot.name}
                              layout
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              className="bg-white p-6 rounded-lg border border-[#a6eddd]/50 shadow-sm hover:shadow-lg transition-all flex flex-col hover:border-[#2ac8a5]/60"
                            >
                              <div className="flex justify-between items-start mb-4">
                                <h3 className="font-extrabold text-xl text-[#073034] leading-tight flex items-center gap-1.5">
                                  {spot.name}
                                  {spot.worldHeritage && <Sparkles className="w-5 h-5 text-[#b7a2f1] shrink-0" />}
                                </h3>
                                <span className="text-[10px] px-3 py-1 bg-[#073034]/5 text-[#073034]/75 rounded-full font-bold whitespace-nowrap">
                                  {spot.level} · {spot.type}
                                </span>
                              </div>
                              <p className="text-sm text-[#073034]/80 flex-grow mb-4 leading-relaxed">{spot.desc}</p>
                              
                              <div className="bg-[#b7a2f1]/10 p-4 rounded-r-lg border-l-[4px] border-[#b7a2f1] mb-6 italic text-xs text-[#073034]/90 border-t-0 border-b-0 border-r-0">
                                📜 {spot.poem}
                              </div>

                              <div className="grid grid-cols-1 gap-2">
                                {/* Quiz Button - reflects session 20-limit randomly and flags exempt status elegantly */}
                                <button 
                                  disabled={attemptedQuizzes[spot.name] || !spot.quiz || answeredCount >= 20}
                                  onClick={() => setQuizTarget(spot)}
                                  className={`w-full py-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm ${
                                    attemptedQuizzes[spot.name] 
                                      ? 'bg-[#073034]/5 text-[#073034]/30 cursor-not-allowed border border-[#a6eddd]/40' 
                                      : !spot.quiz 
                                        ? 'bg-[#073034]/5 text-[#073034]/40 border border-[#a6eddd]/20 cursor-not-allowed'
                                        : answeredCount >= 20
                                          ? 'bg-amber-50 text-amber-500 border border-amber-200 cursor-not-allowed'
                                          : 'bg-[#b7a2f1] text-[#073034] hover:bg-[#c2b7ef] active:scale-95'
                                  }`}
                                >
                                  <BookOpen className="w-4 h-4" /> 
                                  {attemptedQuizzes[spot.name] 
                                    ? '知识小测已作答' 
                                    : !spot.quiz 
                                      ? '本轮免测' 
                                      : answeredCount >= 20 
                                        ? '测试已达20题上限' 
                                        : '知识小测'}
                                </button>

                                {/* Added spots restriction - quizOnly is fully hidden from timeline */}
                                {!spot.quizOnly && (
                                  <button 
                                    onClick={() => addToRoute(spot)}
                                    disabled={showScore || myRoute.length >= MAX_STOPS || myRoute.some(s => s.name === spot.name)}
                                    className="w-full py-3 bg-[#2ac8a5] text-[#073034] hover:bg-[#2ac8a5]/90 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-30 shadow-sm"
                                  >
                                    <MapPin className="w-4 h-4 text-[#073034]" /> 加入路线
                                  </button>
                                )}
                              </div>
                            </motion.div>
                          );
                        });
                      })()}
                    </AnimatePresence>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-[#073034]/40">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center"
                  >
                    <BookOpen className="w-16 h-16 mx-auto mb-4 stroke-[1.5] text-[#2ac8a5] opacity-50" />
                    <p className="text-base font-bold text-[#073034]/65">请选择一座城市，开启探索与设计之旅！</p>
                  </motion.div>
                </div>
              )}
            </div>

            {/* Travel Route Planning Header outside */}
            <div className="flex justify-between items-center mb-4 mt-2">
              <div className="flex items-center gap-2 text-[#073034] font-bold text-lg">
                <MapPin className="w-5 h-5 text-[#2ac8a5]" />
                <span>徽途揽胜 · 旅游路线设计</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#073034]/75 px-3 py-1 bg-white border border-[#a6eddd] rounded-full">
                  {myRoute.length}/{MAX_STOPS} 站已选
                </span>
                {myRoute.length > 0 && !showScore && (
                  <button onClick={clearRoute} className="p-1.5 text-[#073034]/50 hover:text-red-500 transition-colors" title="清空路线">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Travel Route Planning Block */}
            <div className="p-8 bg-white border border-[#a6eddd]/60 rounded-lg shadow-sm">
              <div className="mb-8 p-6 bg-[#073034]/5 rounded-lg border border-dashed border-[#a6eddd] flex flex-wrap items-center justify-center gap-2">
                {myRoute.length === 0 ? (
                  <p className="text-sm text-[#073034]/65 text-center font-medium opacity-80">点击「加入路线」按钮，开始编织您的定制化徽州旅程</p>
                ) : (
                  myRoute.map((stop, idx) => (
                    <div key={stop.name + idx} className="flex items-center gap-2">
                      <button 
                        onClick={() => removeFromRoute(idx)}
                        disabled={showScore}
                        className={`px-3 py-2.5 rounded-lg text-xs font-bold shadow-md transition-all flex flex-col items-center group/btn relative min-w-[80px] ${
                          showScore 
                            ? 'bg-[#073034]/50 text-white/50 cursor-default' 
                            : 'bg-[#073034] text-white hover:bg-[#2ac8a5] hover:text-[#073034]'
                        }`}
                      >
                        <span className={`text-[9px] opacity-70 mb-0.5 whitespace-nowrap ${!showScore && 'group-hover/btn:hidden'}`}>DAY {idx+1}</span>
                        {!showScore && <span className="text-[9px] hidden group-hover/btn:block mb-0.5 whitespace-nowrap">移除此地</span>}
                        <span className="truncate max-w-[70px]">{stop.name}</span>
                      </button>
                      {idx < myRoute.length - 1 && <ChevronRight className="w-3 h-3 text-[#2ac8a5] animate-pulse shrink-0" />}
                    </div>
                  ))
                )}
              </div>

              {myRoute.length > 0 && !showScore && (
                <button 
                  onClick={() => setShowScore(true)}
                  className="w-full mb-8 py-5 bg-[#2ac8a5] text-[#073034] rounded-lg font-bold flex items-center justify-center gap-3 hover:scale-[1.01] transition-all shadow-xl hover:shadow-[#2ac8a5]/20"
                >
                  <Star className="w-6 h-6 fill-[#073034]" /> 查看路线评分
                </button>
              )}

              {scoreData && showScore && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-[#a6eddd]/15 border border-[#a6eddd] rounded-lg p-8 mb-8 backdrop-blur shadow-inner">
                  {!scoreData.isComplete ? (
                    <div className="text-center font-bold text-[#073034] p-2 leading-relaxed">
                      {scoreData.msg}
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col md:flex-row justify-between items-center gap-8">
                        <div className="text-center md:text-left">
                          <div className="flex gap-1.5 justify-center md:justify-start mb-3 text-2xl tracking-wide select-none">
                            {scoreData.stars}
                          </div>
                          <p className="text-3xl font-black text-[#073034] tracking-tight">综合得分：{scoreData.total}</p>
                        </div>
                        <div className="grid grid-cols-3 gap-3 flex-grow max-w-sm">
                          {[
                            { label: '多元度', val: `${scoreData.diversityScore}/35` },
                            { label: '顺畅度', val: `${scoreData.smoothnessScore}/40` },
                            { label: '融合度', val: `${scoreData.cultureScore}/25` }
                          ].map(stat => (
                            <div key={stat.label} className="bg-white p-3 rounded-lg border border-[#a6eddd] text-center shadow-sm">
                              <p className="text-[10px] font-bold text-[#073034] opacity-60 mb-1">{stat.label}</p>
                              <p className="text-sm font-black text-[#2ac8a5]">{stat.val}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      <div className="mt-6 pt-6 border-t border-[#a6eddd]/40 flex flex-col gap-4 text-left">
                        <div>
                          <h4 className="text-sm font-bold text-[#073034] mb-1.5 flex items-center gap-1.5">
                            <span className="w-1.5 h-3.5 bg-[#2ac8a5] rounded-sm inline-block"></span>
                            专家评语
                          </h4>
                          <p className="text-sm text-[#073034]/90 leading-relaxed font-semibold">
                            {scoreData.comment}
                          </p>
                        </div>
                        
                        <div>
                          <h4 className="text-sm font-bold text-[#073034] mb-1.5 flex items-center gap-1.5">
                            <span className="w-1.5 h-3.5 bg-[#b7a2f1] rounded-sm inline-block"></span>
                            改进方向
                          </h4>
                          <p className="text-sm text-[#073034]/90 leading-relaxed font-semibold">
                            {scoreData.suggestion}
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                </motion.div>
              )}

              <div className="flex flex-col gap-4 mt-4">
                <button 
                  onClick={() => {
                    setShowFinalReport(true);
                    triggerGoodbyeEffect();
                  }}
                  className="w-full py-5 bg-[#b2f10c] text-[#073034] rounded-lg text-lg font-bold hover:bg-[#b2f10c]/90 transition-all shadow-xl hover:shadow-[#b2f10c]/25 flex items-center justify-center gap-3"
                >
                  <Award className="w-6 h-6 text-[#073034]" /> 提交并查看总得分
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* Quiz Modal */}
      <AnimatePresence>
        {quizTarget && quizTarget.quiz && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-[#073034]/85 backdrop-blur-md" />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 50 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 50 }}
              className="relative w-full max-w-lg bg-white rounded-lg p-10 shadow-2xl overflow-hidden border border-[#a6eddd]"
            >
              <div className="mb-4">
                <span className="px-4 py-1 bg-[#b7a2f1]/20 text-[#073034] rounded-full text-[10px] font-black uppercase tracking-widest mb-4 inline-block">徽风小课堂</span>
                <h3 className="text-2xl font-bold text-[#073034] flex items-center gap-3">
                  <BookOpen className="w-7 h-7 text-[#2ac8a5]" />
                  {quizTarget.name}
                </h3>
              </div>
              
              <p className="text-[#073034]/90 text-sm mb-6 leading-relaxed font-bold font-sans">
                {quizTarget.quiz.q}
              </p>

              <div className="space-y-3 mb-10">
                {quizTarget.quiz.opts.map((opt, idx) => (
                  <button
                    key={idx} disabled={isQuizSubmitted} onClick={() => setSelectedOptionIdx(idx)}
                    className={`w-full text-left px-6 py-5 rounded-lg transition-all text-sm font-bold border-2 ${
                      selectedOptionIdx === idx 
                        ? 'bg-[#a6eddd]/20 border-[#2ac8a5] text-[#073034]' 
                        : 'bg-white border-[#a6eddd]/40 text-[#073034]/80 hover:border-[#2ac8a5]'
                    } ${isQuizSubmitted ? 'cursor-not-allowed opacity-80' : ''}`}
                  >
                    <span className={`inline-block mr-4 ${selectedOptionIdx === idx ? 'text-[#2ac8a5]' : 'text-stone-300'}`}>{String.fromCharCode(65 + idx)}.</span>
                    {opt}
                  </button>
                ))}
              </div>

              <AnimatePresence>
                {quizFeedback && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }} 
                    animate={{ opacity: 1, height: 'auto' }} 
                    className={`p-5 rounded-lg flex items-center gap-4 text-sm font-bold mb-8 ${
                      quizFeedback.correct 
                        ? 'bg-[#a4e004]/15 border border-[#a4e004]/60 text-[#073034]' 
                        : 'bg-red-50 border border-red-200 text-red-800'
                    }`}
                  >
                    {quizFeedback.correct ? <CheckCircle2 className="w-5 h-5 text-[#2ac8a5] shrink-0" /> : <X className="w-5 h-5 text-red-500 shrink-0" />}
                    <p>{quizFeedback.msg}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-col gap-4">
                {!isQuizSubmitted ? (
                  <button 
                    disabled={selectedOptionIdx === null} 
                    onClick={submitQuiz} 
                    className="w-full py-5 bg-[#2ac8a5] text-[#073034] font-black rounded-lg hover:bg-[#2ac8a5]/90 transition-all shadow-lg active:scale-95 disabled:opacity-45"
                  >
                    确定
                  </button>
                ) : (
                  <button 
                    onClick={closeQuiz} 
                    className="w-full py-5 bg-[#073034] text-white font-black rounded-lg hover:bg-[#073034]/90 transition-all shadow-lg active:scale-95"
                  >
                    继续
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Score Modal */}
      <AnimatePresence>
        {showFinalReport && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-[#073034]/85 backdrop-blur-md" onClick={() => { if (goodbyeAudioFinished) setShowFinalReport(false); }} />
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="relative w-full max-w-xl bg-white border border-[#a6eddd] rounded-lg p-6 md:p-8 max-h-[95vh] overflow-y-auto shadow-2xl text-center">
              <div className="w-64 md:w-80 mx-auto -mt-4 mb-2 flex items-center justify-center relative">
                <img 
                  src={goodbyeGif} 
                  alt="Achievement GIF" 
                  className="w-full h-auto max-h-[220px] md:max-h-[280px] object-contain rounded-2xl drop-shadow-[0_8px_25px_rgba(42,200,165,0.4)]"
                  referrerPolicy="no-referrer"
                />
              </div>
              <h3 className="text-xl md:text-2xl font-sans font-black text-[#073034] mb-3 mt-0">{userName}同学，您的成绩已记录</h3>
              
              <div className="bg-[#073034]/5 rounded-lg p-5 mb-4 border border-[#a6eddd]/30">
                <p className="text-[#073034]/65 text-xs font-bold uppercase tracking-widest mb-1">综合总得分</p>
                <p className="text-4xl md:text-5xl font-black text-[#2ac8a5] tracking-tighter">
                  {(quizScore * 5) + (showScore ? scoreData.total : 0)} 
                  <span className="text-xl text-[#073034]/30 font-normal mx-2">/</span> 
                  200
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-[#073034]/5 p-3 rounded-lg flex flex-col items-center justify-center border border-[#a6eddd]/20">
                  <span className="text-[10px] font-bold text-[#073034]/55 uppercase mb-0.5">知识小测得分</span>
                  <span className="text-base font-black text-[#073034]">{quizScore * 5} / 100</span>
                  <span className="text-[9px] text-slate-400">({quizScore} / 20 答对)</span>
                </div>
                <div className="bg-[#073034]/5 p-3 rounded-lg flex flex-col items-center justify-center border border-[#a6eddd]/20">
                  <span className="text-[10px] font-bold text-[#073034]/55 uppercase mb-0.5">路线规划评分</span>
                  <span className="text-base font-black text-[#073034]">{showScore ? scoreData.total : "--"} / 100</span>
                </div>
              </div>

              <button 
                onClick={() => setShowFinalReport(false)}
                disabled={!goodbyeAudioFinished}
                className="w-full py-4 bg-[#073034] text-white font-black rounded-lg hover:bg-[#073034]/90 transition-all shadow-md disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {!goodbyeAudioFinished ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[#073034] border-t-transparent rounded-full animate-spin"></span>
                    <span>语音播放完后可点击确定...</span>
                  </>
                ) : (
                  "确定返回"
                )}
              </button>

              {!goodbyeAudioFinished && (
                <div className="mt-3 text-center">
                  <button
                    type="button"
                    onClick={() => setGoodbyeAudioFinished(true)}
                    className="text-xs text-[#073034]/50 hover:text-[#073034] font-semibold underline"
                  >
                    🔇 跳过语音
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Video Overlay Player */}
      <AnimatePresence>
        {openVideoCity && CITY_VIDEOS[openVideoCity] && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpenVideoCity(null)} // Click anywhere in the blank/dark overlay background to close
              className="absolute inset-0 bg-[#073034]/90 backdrop-blur-md cursor-pointer"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="relative w-full max-w-4xl bg-[#073034] border border-[#a6eddd]/30 rounded-2xl shadow-2xl overflow-hidden z-10"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b border-[#a6eddd]/10 bg-[#073034]">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                  </span>
                  <h3 className="text-white font-extrabold text-base md:text-lg select-none">
                    {openVideoCity} · {CITY_VIDEOS[openVideoCity].title}
                  </h3>
                </div>
                <button
                  onClick={() => setOpenVideoCity(null)}
                  className="p-1.5 rounded-full bg-white/10 text-white hover:bg-[#2ac8a5] hover:text-[#073034] transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Player Body */}
              <div className="aspect-video bg-black flex items-center justify-center overflow-hidden">
                {CITY_VIDEOS[openVideoCity].embedUrlOrHtml.includes('<iframe') ? (
                  <div
                    className="w-full h-full [&_iframe]:w-full [&_iframe]:h-full select-none"
                    dangerouslySetInnerHTML={{
                      __html: CITY_VIDEOS[openVideoCity].embedUrlOrHtml
                    }}
                  />
                ) : (
                  <video
                    src={CITY_VIDEOS[openVideoCity].embedUrlOrHtml}
                    className="w-full h-full outline-none"
                    controls
                    autoPlay
                    loop
                    playsInline
                  />
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>


    </div>
  );
}

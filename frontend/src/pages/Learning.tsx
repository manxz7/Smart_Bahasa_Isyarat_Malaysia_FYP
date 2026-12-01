import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, BookOpen, Play, CheckCircle2, Clock, Trophy, Star, HandMetal, Target, Home, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import LessonViewer from "@/components/LessonViewer";

interface Lesson {
  id: string;
  title: string;
  description: string;
  duration: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  signs: string[];
}

interface Category {
  id: string;
  name: string;
  icon: React.ReactNode;
  lessons: Lesson[];
}

// BIM-specific lessons data - Updated with complete categories
const lessonsData: Category[] = [
  {
    id: 'alphabet',
    name: 'Alphabet (A-Z)',
    icon: <BookOpen className="h-5 w-5" />,
    lessons: [
      {
        id: 'alphabet-1',
        title: 'Letters A-M',
        description: 'Master the first half of BIM alphabet',
        duration: '20 min',
        level: 'beginner',
        signs: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M']
      },
      {
        id: 'alphabet-2',
        title: 'Letters N-Z',
        description: 'Complete the BIM alphabet',
        duration: '20 min',
        level: 'beginner',
        signs: ['N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z']
      }
    ]
  },
  {
    id: 'ucapan',
    name: 'Ucapan (Greetings)',
    icon: <HandMetal className="h-5 w-5" />,
    lessons: [
      {
        id: 'ucapan-1',
        title: 'Greetings & Farewells',
        description: 'Essential Islamic and common greetings',
        duration: '25 min',
        level: 'beginner',
        signs: ['Assalamualaikum', 'Waalaikumussalam', 'Hello', 'Selamat datang', 'Selamat jalan']
      },
      {
        id: 'ucapan-2',
        title: 'Time-Based Greetings',
        description: 'Greetings for different times of day',
        duration: '20 min',
        level: 'beginner',
        signs: ['Selamat pagi', 'Selamat tengahari', 'Selamat petang', 'Selamat malam']
      },
      {
        id: 'ucapan-3',
        title: 'Special Occasions',
        description: 'Celebration and event greetings',
        duration: '18 min',
        level: 'intermediate',
        signs: ['Selamat ulang tahun', 'Selamat hari jadi', 'Tahniah', 'Selamat']
      },
      {
        id: 'ucapan-4',
        title: 'Courtesy Phrases',
        description: 'Polite expressions and common courtesies',
        duration: '20 min',
        level: 'beginner',
        signs: ['Terima kasih', 'Sama-sama', 'Maaf', 'Sila', 'Tolong', 'Apa khabar', 'Khabar baik']
      }
    ]
  },
  {
    id: 'kata-ganti',
    name: 'Kata Ganti Nama (Pronouns)',
    icon: <Target className="h-5 w-5" />,
    lessons: [
      {
        id: 'kata-ganti-1',
        title: 'Personal Pronouns',
        description: 'I, you, they, we in BIM',
        duration: '15 min',
        level: 'beginner',
        signs: ['Saya', 'Awak', 'Dia', 'Kami', 'Kamu', 'Kita', 'Mereka']
      },
      {
        id: 'kata-ganti-2',
        title: 'Titles & Honorifics',
        description: 'Respectful forms of address',
        duration: '18 min',
        level: 'intermediate',
        signs: ['Encik', 'Cik', 'Tuan', 'Puan', 'Dato\'', 'Datin']
      },
      {
        id: 'kata-ganti-3',
        title: 'Identity',
        description: 'Talking about names and identity',
        duration: '10 min',
        level: 'beginner',
        signs: ['Nama']
      }
    ]
  },
  {
    id: 'kata-tanya',
    name: 'Kata Tanya (Questions)',
    icon: <BookOpen className="h-5 w-5" />,
    lessons: [
      {
        id: 'kata-tanya-1',
        title: 'Basic Question Words',
        description: 'Who, what, where, when, why, how',
        duration: '20 min',
        level: 'beginner',
        signs: ['Apa', 'Siapa', 'Bila', 'Mana', 'Mengapa', 'Bagaimana', 'Berapa']
      },
      {
        id: 'kata-tanya-2',
        title: 'Question Formation',
        description: 'Asking and answering questions',
        duration: '15 min',
        level: 'intermediate',
        signs: ['Soalan', 'Tanya', 'Kalau', 'Yang mana']
      }
    ]
  },
  {
    id: 'kata-penghubung',
    name: 'Kata Penghubung (Connectors)',
    icon: <Star className="h-5 w-5" />,
    lessons: [
      {
        id: 'kata-penghubung-1',
        title: 'Basic Connectors',
        description: 'And, or, with, from',
        duration: '18 min',
        level: 'intermediate',
        signs: ['Dan', 'Atau', 'Dengan', 'Daripada', 'Ke']
      },
      {
        id: 'kata-penghubung-2',
        title: 'Demonstratives & Logic',
        description: 'This, that, because, so that',
        duration: '20 min',
        level: 'intermediate',
        signs: ['Ini', 'Itu', 'Kerana', 'Supaya', 'Kemudian', 'Tetapi']
      },
      {
        id: 'kata-penghubung-3',
        title: 'Qualifiers',
        description: 'All, only, without',
        duration: '12 min',
        level: 'intermediate',
        signs: ['Semua', 'Tanpa', 'Tadi']
      }
    ]
  },
  {
    id: 'kata-bantu',
    name: 'Kata Bantu (Auxiliaries)',
    icon: <HandMetal className="h-5 w-5" />,
    lessons: [
      {
        id: 'kata-bantu-1',
        title: 'Modal Verbs',
        description: 'Can, must, for, already, not yet',
        duration: '15 min',
        level: 'beginner',
        signs: ['Boleh', 'Tidak boleh', 'Mesti', 'Untuk', 'Sudah', 'Belum']
      },
      {
        id: 'kata-bantu-2',
        title: 'Negation & Affirmation',
        description: 'Yes, no, not',
        duration: '10 min',
        level: 'beginner',
        signs: ['Ya', 'Tidak']
      }
    ]
  },
  {
    id: 'kata-kerja',
    name: 'Kata Kerja (Verbs)',
    icon: <Target className="h-5 w-5" />,
    lessons: [
      {
        id: 'kata-kerja-1',
        title: 'Basic Actions',
        description: 'Common everyday verbs',
        duration: '25 min',
        level: 'beginner',
        signs: ['Ambil', 'Bawa', 'Beri', 'Cari', 'Dengar', 'Jumpa', 'Baca', 'Ikut']
      },
      {
        id: 'kata-kerja-2',
        title: 'Movement Verbs',
        description: 'Actions involving movement',
        duration: '20 min',
        level: 'beginner',
        signs: ['Berjalan', 'Bangun', 'Angkat', 'Basuh']
      },
      {
        id: 'kata-kerja-3',
        title: 'Communication & Care',
        description: 'Speaking, caring, and storytelling',
        duration: '18 min',
        level: 'intermediate',
        signs: ['Cerita', 'Jaga', 'Buat', 'Kenyang', 'Lahir', 'Rehat']
      }
    ]
  },
  {
    id: 'kata-sifat',
    name: 'Kata Sifat (Adjectives)',
    icon: <BookOpen className="h-5 w-5" />,
    lessons: [
      {
        id: 'kata-sifat-1',
        title: 'Positive Qualities',
        description: 'Good, beautiful, clean, correct',
        duration: '20 min',
        level: 'beginner',
        signs: ['Baik', 'Cantik', 'Bersih', 'Betul', 'Benar', 'Baharu']
      },
      {
        id: 'kata-sifat-2',
        title: 'Size & Quantity',
        description: 'Big, many, heavy, deep',
        duration: '18 min',
        level: 'beginner',
        signs: ['Besar', 'Banyak', 'Berat', 'Dalam', 'Luar', 'Gemuk']
      },
      {
        id: 'kata-sifat-3',
        title: 'States & Positions',
        description: 'Standing, sitting, open',
        duration: '15 min',
        level: 'intermediate',
        signs: ['Berdiri', 'Duduk', 'Buka', 'Faham', 'Hidup']
      },
      {
        id: 'kata-sifat-4',
        title: 'Character Traits',
        description: 'Brave, respectful, ugly',
        duration: '12 min',
        level: 'intermediate',
        signs: ['Berani', 'Hormat', 'Hodoh', 'Beli']
      }
    ]
  },
  {
    id: 'keluarga',
    name: 'Keluarga (Family)',
    icon: <Star className="h-5 w-5" />,
    lessons: [
      {
        id: 'keluarga-1',
        title: 'Immediate Family',
        description: 'Parents and siblings',
        duration: '20 min',
        level: 'beginner',
        signs: ['Bapa', 'Emak', 'Abang', 'Kakak', 'Adik lelaki', 'Adik perempuan']
      },
      {
        id: 'keluarga-2',
        title: 'Extended Family',
        description: 'Grandparents, aunts, uncles',
        duration: '18 min',
        level: 'beginner',
        signs: ['Datuk', 'Nenek', 'Bapa saudara', 'Emak saudara', 'Sepupu']
      },
      {
        id: 'keluarga-3',
        title: 'Children & Marriage',
        description: 'Sons, daughters, spouse',
        duration: '20 min',
        level: 'intermediate',
        signs: ['Anak', 'Anak lelaki', 'Anak perempuan', 'Bayi', 'Cucu', 'Suami', 'Isteri', 'Kahwin']
      },
      {
        id: 'keluarga-4',
        title: 'Gender & Relations',
        description: 'Male, female, friend, family',
        duration: '15 min',
        level: 'beginner',
        signs: ['Lelaki', 'Perempuan', 'Kawan', 'Keluarga', 'Orang']
      }
    ]
  },
  {
    id: 'perasaan',
    name: 'Perasaan (Feelings)',
    icon: <HandMetal className="h-5 w-5" />,
    lessons: [
      {
        id: 'perasaan-1',
        title: 'Basic Emotions',
        description: 'Happy, sad, love, hate',
        duration: '18 min',
        level: 'beginner',
        signs: ['Gembira', 'Sedih', 'Cinta', 'Benci', 'Suka', 'Tidak suka']
      },
      {
        id: 'perasaan-2',
        title: 'Complex Feelings',
        description: 'Proud, jealous, worried, free',
        duration: '20 min',
        level: 'intermediate',
        signs: ['Bangga', 'Cemburu', 'Bimbang', 'Bebas', 'Malu', 'Rindu']
      },
      {
        id: 'perasaan-3',
        title: 'States of Mind',
        description: 'Patient, bored, angry, surprised',
        duration: '18 min',
        level: 'intermediate',
        signs: ['Sabar', 'Bosan', 'Geram', 'Terkejut', 'Mengantuk']
      },
      {
        id: 'perasaan-4',
        title: 'Virtues',
        description: 'Kind-hearted and general feelings',
        duration: '12 min',
        level: 'beginner',
        signs: ['Baik hati', 'Perasaan']
      }
    ]
  },
  {
    id: 'nombor',
    name: 'Nombor (Numbers)',
    icon: <Target className="h-5 w-5" />,
    lessons: [
      {
        id: 'nombor-1',
        title: 'Numbers 1-12',
        description: 'Basic counting from one to twelve',
        duration: '18 min',
        level: 'beginner',
        signs: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']
      },
      {
        id: 'nombor-2',
        title: 'Numbers 13-23',
        description: 'Continue counting to twenty-three',
        duration: '18 min',
        level: 'beginner',
        signs: ['13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23']
      },
      {
        id: 'nombor-3',
        title: 'Large Numbers',
        description: 'Tens, hundreds, thousands, millions',
        duration: '20 min',
        level: 'intermediate',
        signs: ['30', '40', '100', '1000', '1000000']
      }
    ]
  }
];

const Learning = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeCategory, setActiveCategory] = useState('alphabet');
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuthAndLoadProgress = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        await loadProgress(user.id);
      }
      setIsLoading(false);
    };

    checkAuthAndLoadProgress();
  }, []);

  const loadProgress = async (uid: string) => {
    const { data, error } = await supabase
      .from('learning_progress')
      .select('lesson_id')
      .eq('user_id', uid)
      .eq('completed', true);

    if (error) {
      console.error('Error loading progress:', error);
      return;
    }

    if (data) {
      setCompletedLessons(new Set(data.map(item => item.lesson_id)));
    }
  };

  const handleLessonComplete = async () => {
    if (!selectedLesson || !userId) {
      setIsViewerOpen(false);
      setSelectedLesson(null);
      return;
    }

    const isAlreadyCompleted = completedLessons.has(selectedLesson.id);

    if (!isAlreadyCompleted) {
      const { error } = await supabase
        .from('learning_progress')
        .upsert({
          user_id: userId,
          lesson_id: selectedLesson.id,
          category_id: activeCategory,
          completed: true,
          completed_at: new Date().toISOString()
        }, { onConflict: 'user_id,lesson_id' });

      if (error) {
        console.error('Error saving progress:', error);
        toast({
          title: "Error",
          description: "Failed to save your progress",
          variant: "destructive"
        });
      } else {
        setCompletedLessons(prev => new Set([...prev, selectedLesson.id]));
        toast({
          title: "Lesson Completed! 🎉",
          description: `You've completed "${selectedLesson.title}"`,
        });
      }
    }

    setIsViewerOpen(false);
    setSelectedLesson(null);
  };

  const startLesson = (lesson: Lesson) => {
    setSelectedLesson(lesson);
    setIsViewerOpen(true);
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'beginner': return 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300';
      case 'intermediate': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300';
      case 'advanced': return 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getCategoryProgress = (category: Category) => {
    const completed = category.lessons.filter(l => completedLessons.has(l.id)).length;
    return Math.round((completed / category.lessons.length) * 100);
  };

  const handleResetProgress = async (categoryId: string) => {
    if (!userId) return;

    const category = lessonsData.find(c => c.id === categoryId);
    if (!category) return;

    const confirmed = window.confirm(
      `Are you sure you want to reset all progress for "${category.name}"?\n\nThis will allow you to practice the lessons again.`
    );

    if (!confirmed) return;

    const lessonIds = category.lessons.map(l => l.id);

    const { error } = await supabase
      .from('learning_progress')
      .delete()
      .eq('user_id', userId)
      .in('lesson_id', lessonIds);

    if (error) {
      console.error('Error resetting progress:', error);
      toast({
        title: "Error",
        description: "Failed to reset progress",
        variant: "destructive"
      });
    } else {
      // Update local state
      const newCompleted = new Set(completedLessons);
      lessonIds.forEach(id => newCompleted.delete(id));
      setCompletedLessons(newCompleted);

      toast({
        title: "Progress Reset! 🔄",
        description: `You can now practice "${category.name}" lessons again`,
      });
    }
  };

  const totalLessons = lessonsData.reduce((acc, cat) => acc + cat.lessons.length, 0);
  const totalCompleted = completedLessons.size;
  const overallProgress = Math.round((totalCompleted / totalLessons) * 100);

  const activeData = lessonsData.find(c => c.id === activeCategory);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-background to-green-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <nav className="bg-card/80 backdrop-blur-md border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button variant="ghost" onClick={() => navigate(-1)}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground">Learning Module</h1>
                <p className="text-xs text-muted-foreground">Learn Bahasa Isyarat Malaysia (BIM)</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => navigate('/')}>
                <Home className="mr-2 h-4 w-4" />
                Home
              </Button>
              <Button onClick={() => navigate('/translator')}>
                Practice Now
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Progress Overview */}
        <Card className="border-0 shadow-lg mb-8">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-foreground">Your Learning Progress</h2>
                <p className="text-muted-foreground">{totalCompleted} of {totalLessons} lessons completed</p>
              </div>
              <div className="flex items-center gap-2">
                <Trophy className="h-8 w-8 text-yellow-500" />
                <span className="text-3xl font-bold text-foreground">{overallProgress}%</span>
              </div>
            </div>
            <Progress value={overallProgress} className="h-3" />
          </CardContent>
        </Card>

        {/* Category Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {lessonsData.map((category) => {
            const progress = getCategoryProgress(category);
            const isComplete = progress === 100;
            return (
              <Card
                key={category.id}
                className={`border-0 shadow-md cursor-pointer transition-all hover:shadow-lg ${
                  isComplete
                    ? 'bg-green-50 dark:bg-green-950/30 ring-2 ring-green-500'
                    : activeCategory === category.id
                      ? 'ring-2 ring-primary'
                      : ''
                }`}
                onClick={() => setActiveCategory(category.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`p-2 rounded-lg ${isComplete ? 'bg-green-500/20 text-green-600 dark:text-green-400' : 'bg-primary/10 text-primary'}`}>
                      {category.icon}
                    </div>
                    <span className="font-semibold text-foreground text-sm">{category.name}</span>
                  </div>
                  <Progress
                    value={progress}
                    className={`h-2 mb-1 ${isComplete ? '[&>div]:bg-green-500' : ''}`}
                  />
                  <div className="flex items-center justify-between">
                    <p className={`text-xs font-semibold ${isComplete ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}`}>
                      {progress}% complete {isComplete && '✓'}
                    </p>
                    {isComplete && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleResetProgress(category.id);
                        }}
                        className="h-7 px-2 text-green-600 hover:text-green-700 hover:bg-green-100 dark:text-green-400 dark:hover:bg-green-950"
                      >
                        <RotateCcw className="h-3 w-3 mr-1" />
                        <span className="text-xs">Reset</span>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Lessons */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">
              {activeData?.name} Lessons
            </CardTitle>
            <CardDescription>
              Complete lessons to improve your BIM sign language skills
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {activeData?.lessons.map((lesson) => {
                const isCompleted = completedLessons.has(lesson.id);
                return (
                  <Card
                    key={lesson.id}
                    className={`border transition-all hover:shadow-md ${isCompleted ? 'bg-green-50/50 border-green-200 dark:bg-green-950/20 dark:border-green-800' : 'hover:border-primary/50'}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            {isCompleted ? (
                              <CheckCircle2 className="h-5 w-5 text-green-600" />
                            ) : (
                              <Play className="h-5 w-5 text-muted-foreground" />
                            )}
                            <h3 className="font-semibold text-foreground">{lesson.title}</h3>
                            <Badge className={getLevelColor(lesson.level)}>
                              {lesson.level}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-3 ml-8">{lesson.description}</p>
                          <div className="flex items-center gap-4 ml-8">
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {lesson.duration}
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {lesson.signs.slice(0, 4).map((sign, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {sign}
                                </Badge>
                              ))}
                              {lesson.signs.length > 4 && (
                                <Badge variant="outline" className="text-xs">
                                  +{lesson.signs.length - 4} more
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant={isCompleted ? "outline" : "default"}
                          size="sm"
                          onClick={() => startLesson(lesson)}
                        >
                          {isCompleted ? 'Review' : 'Start'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Quick Tips */}
        <Card className="border-0 shadow-lg mt-8">
          <CardHeader>
            <CardTitle className="text-lg">Learning Tips 💡</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-blue-50 border border-blue-100 dark:bg-blue-950/30 dark:border-blue-800">
                <h4 className="font-semibold text-blue-800 dark:text-blue-300 mb-2">📚 Practice Daily</h4>
                <p className="text-sm text-blue-700 dark:text-blue-400">Spend 10-15 minutes each day to build muscle memory for BIM signs</p>
              </div>
              <div className="p-4 rounded-lg bg-green-50 border border-green-100 dark:bg-green-950/30 dark:border-green-800">
                <h4 className="font-semibold text-green-800 dark:text-green-300 mb-2">🎯 Use the Translator</h4>
                <p className="text-sm text-green-700 dark:text-green-400">Practice what you learn using our real-time translator immediately</p>
              </div>
              <div className="p-4 rounded-lg bg-purple-50 border border-purple-100 dark:bg-purple-950/30 dark:border-purple-800">
                <h4 className="font-semibold text-purple-800 dark:text-purple-300 mb-2">👁️ Watch & Repeat</h4>
                <p className="text-sm text-purple-700 dark:text-purple-400">Mirror the hand movements carefully for accurate signing</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* System Integration Info */}
        <Card className="border-0 shadow-lg mt-8 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30">
          <CardContent className="p-6">
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              Ready to Practice?
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Our translator recognizes <strong>25 static gestures (A-Z alphabet)</strong> and <strong>5 dynamic phrases (Salam, Terima Kasih, Tolong, Ya, Tidak)</strong>.
              Learn them here, then test your skills in real-time!
            </p>
            <Button onClick={() => navigate('/translator')} className="w-full">
              <Play className="mr-2 h-4 w-4" />
              Open Translator & Practice Now
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Lesson Viewer Dialog */}
      {selectedLesson && (
        <LessonViewer
          lesson={selectedLesson}
          isOpen={isViewerOpen}
          onClose={() => {
            setIsViewerOpen(false);
            setSelectedLesson(null);
          }}
          onComplete={handleLessonComplete}
          isCompleted={completedLessons.has(selectedLesson.id)}
        />
      )}
    </div>
  );
};

export default Learning;

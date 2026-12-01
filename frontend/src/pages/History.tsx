
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Camera, Search, Download, Trash2, Calendar, Clock, Volume2, ArrowLeft, User, Home, FileText } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { fetchTranslationHistoryWithSessions, clearTranslationHistory, getUserStatistics } from "@/lib/database";
import { supabase } from "@/integrations/supabase/client";

const History = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [statistics, setStatistics] = useState({
    totalTranslations: 0,
    voiceOutputs: 0,
    avgConfidence: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check authentication
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthenticated(!!session);
      if (session) {
        loadHistoryData();
      } else {
        setIsLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session);
      if (session) {
        loadHistoryData();
      } else {
        setHistoryData([]);
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Load history data from Supabase
  const loadHistoryData = async () => {
    setIsLoading(true);
    try {
      const [history, stats] = await Promise.all([
        fetchTranslationHistoryWithSessions(100),
        getUserStatistics(),
      ]);

      // Transform data to match component format
      const transformedHistory = history.map((item) => ({
        id: item.id,
        translation: item.full_translation,
        timestamp: new Date(item.created_at).toLocaleString(),
        confidence: item.confidence || 0,
        voicePlayed: item.voice_played,
        session: item.session_name || 'Unnamed Session',
      }));

      setHistoryData(transformedHistory);
      setStatistics(stats);
    } catch (error) {
      console.error("Error loading history:", error);
      toast({
        title: "Error",
        description: "Failed to load translation history",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredHistory = historyData.filter(item =>
    item.translation.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.session.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleClearAll = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Not Authenticated",
        description: "Please login to clear history",
        variant: "destructive",
      });
      return;
    }

    try {
      await clearTranslationHistory();
      setHistoryData([]);
      toast({
        title: "History Cleared",
        description: "All translation history has been deleted",
      });
    } catch (error) {
      console.error("Error clearing history:", error);
      toast({
        title: "Error",
        description: "Failed to clear history",
        variant: "destructive",
      });
    }
  };

  const exportToCSV = () => {
    const csvContent = [
      ['Translation', 'Timestamp', 'Confidence', 'Voice Played', 'Session'],
      ...filteredHistory.map(item => [
        item.translation,
        item.timestamp,
        `${item.confidence}%`,
        item.voicePlayed ? 'Yes' : 'No',
        item.session
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `translation-history-${new Date().toISOString()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Export Complete",
      description: "History exported to CSV file",
    });
  };

  const exportToPDF = async () => {
    try {
      // Dynamically import jsPDF to avoid bundle bloat
      const { jsPDF } = await import('jspdf');

      const doc = new jsPDF();

      // Title
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('BIM Sign Language Translation History', 20, 20);

      // Date
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 30);

      // Statistics
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Statistics:', 20, 40);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Total Translations: ${statistics.totalTranslations}`, 20, 47);
      doc.text(`Average Confidence: ${statistics.avgConfidence}%`, 20, 54);

      // Translations as paragraph
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Translated Text:', 20, 67);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);

      // Combine all translations into a paragraph
      const translationText = filteredHistory
        .map(item => item.translation)
        .join(' ');

      // Split text to fit page width (max 170 units width)
      const splitText = doc.splitTextToSize(translationText, 170);

      // Add text starting from y position 75
      let yPosition = 75;
      const lineHeight = 7;
      const pageHeight = doc.internal.pageSize.height;
      const bottomMargin = 20;

      splitText.forEach((line: string) => {
        // Check if we need a new page
        if (yPosition + lineHeight > pageHeight - bottomMargin) {
          doc.addPage();
          yPosition = 20; // Reset to top of new page
        }

        doc.text(line, 20, yPosition);
        yPosition += lineHeight;
      });

      // Save the PDF
      doc.save(`translation-history-${new Date().toISOString().split('T')[0]}.pdf`);

      toast({
        title: "Export Complete",
        description: "History exported to PDF file",
      });
    } catch (error) {
      console.error('Error exporting PDF:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export PDF. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Export as Plain Text (.txt)
  const exportToTXT = () => {
    let txtContent = `BIM Sign Language Translation History\n`;
    txtContent += `Generated: ${new Date().toLocaleString()}\n`;
    txtContent += `\n${'='.repeat(60)}\n\n`;

    txtContent += `STATISTICS:\n`;
    txtContent += `Total Translations: ${statistics.totalTranslations}\n`;
    txtContent += `Voice Outputs: ${statistics.voiceOutputs}\n`;
    txtContent += `Average Confidence: ${statistics.avgConfidence}%\n`;
    txtContent += `\n${'='.repeat(60)}\n\n`;

    txtContent += `TRANSLATED TEXT:\n\n`;
    txtContent += filteredHistory.map(item => item.translation).join(' ');

    txtContent += `\n\n${'='.repeat(60)}\n\n`;
    txtContent += `DETAILED RECORDS:\n\n`;

    filteredHistory.forEach((item, index) => {
      txtContent += `${index + 1}. ${item.translation}\n`;
      txtContent += `   Time: ${item.timestamp}\n`;
      txtContent += `   Confidence: ${item.confidence}%\n`;
      txtContent += `   Voice: ${item.voicePlayed ? 'Yes' : 'No'}\n`;
      txtContent += `   Session: ${item.session}\n\n`;
    });

    const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `translation-history-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Export Complete",
      description: "History exported to TXT file",
    });
  };

  // Export as JSON
  const exportToJSON = () => {
    const jsonData = {
      exportDate: new Date().toISOString(),
      statistics: {
        totalTranslations: statistics.totalTranslations,
        voiceOutputs: statistics.voiceOutputs,
        avgConfidence: statistics.avgConfidence
      },
      translations: filteredHistory.map(item => ({
        id: item.id,
        translation: item.translation,
        timestamp: item.timestamp,
        confidence: item.confidence,
        voicePlayed: item.voicePlayed,
        session: item.session
      }))
    };

    const jsonString = JSON.stringify(jsonData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `translation-history-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Export Complete",
      description: "History exported to JSON file",
    });
  };

  // Export as Markdown (.md)
  const exportToMarkdown = () => {
    let mdContent = `# BIM Sign Language Translation History\n\n`;
    mdContent += `**Generated:** ${new Date().toLocaleString()}\n\n`;
    mdContent += `---\n\n`;

    mdContent += `## 📊 Statistics\n\n`;
    mdContent += `- **Total Translations:** ${statistics.totalTranslations}\n`;
    mdContent += `- **Voice Outputs:** ${statistics.voiceOutputs}\n`;
    mdContent += `- **Average Confidence:** ${statistics.avgConfidence}%\n\n`;
    mdContent += `---\n\n`;

    mdContent += `## 📝 Translated Text\n\n`;
    mdContent += filteredHistory.map(item => item.translation).join(' ');
    mdContent += `\n\n---\n\n`;

    mdContent += `## 🗂️ Detailed Records\n\n`;

    filteredHistory.forEach((item, index) => {
      mdContent += `### ${index + 1}. ${item.translation}\n\n`;
      mdContent += `- **Time:** ${item.timestamp}\n`;
      mdContent += `- **Confidence:** ${item.confidence}%\n`;
      mdContent += `- **Voice:** ${item.voicePlayed ? '✅ Yes' : '❌ No'}\n`;
      mdContent += `- **Session:** ${item.session}\n\n`;
    });

    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `translation-history-${new Date().toISOString().split('T')[0]}.md`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Export Complete",
      description: "History exported to Markdown file",
    });
  };

  // Export as Word Document (.docx)
  const exportToDOCX = async () => {
    try {
      // Dynamically import docx library
      const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = await import('docx');

      // Create document
      const doc = new Document({
        sections: [{
          properties: {},
          children: [
            // Title
            new Paragraph({
              text: "BIM Sign Language Translation History",
              heading: HeadingLevel.HEADING_1,
              alignment: AlignmentType.CENTER,
              spacing: { after: 200 }
            }),

            // Date
            new Paragraph({
              children: [
                new TextRun({
                  text: `Generated: ${new Date().toLocaleString()}`,
                  italics: true
                })
              ],
              alignment: AlignmentType.CENTER,
              spacing: { after: 400 }
            }),

            // Statistics Section
            new Paragraph({
              text: "Statistics",
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 200, after: 200 }
            }),
            new Paragraph({
              children: [
                new TextRun({ text: "Total Translations: ", bold: true }),
                new TextRun({ text: `${statistics.totalTranslations}` })
              ],
              spacing: { after: 100 }
            }),
            new Paragraph({
              children: [
                new TextRun({ text: "Voice Outputs: ", bold: true }),
                new TextRun({ text: `${statistics.voiceOutputs}` })
              ],
              spacing: { after: 100 }
            }),
            new Paragraph({
              children: [
                new TextRun({ text: "Average Confidence: ", bold: true }),
                new TextRun({ text: `${statistics.avgConfidence}%` })
              ],
              spacing: { after: 400 }
            }),

            // Translated Text Section
            new Paragraph({
              text: "Translated Text",
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 200, after: 200 }
            }),
            new Paragraph({
              text: filteredHistory.map(item => item.translation).join(' '),
              spacing: { after: 400 }
            }),

            // Detailed Records Section
            new Paragraph({
              text: "Detailed Records",
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 200, after: 200 }
            }),

            // Add each translation record
            ...filteredHistory.flatMap((item, index) => [
              new Paragraph({
                children: [
                  new TextRun({ text: `${index + 1}. `, bold: true }),
                  new TextRun({ text: item.translation, bold: true })
                ],
                spacing: { before: 200, after: 100 }
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: "Time: " }),
                  new TextRun({ text: item.timestamp })
                ],
                spacing: { after: 50 }
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: "Confidence: " }),
                  new TextRun({ text: `${item.confidence}%` })
                ],
                spacing: { after: 50 }
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: "Voice: " }),
                  new TextRun({ text: item.voicePlayed ? 'Yes' : 'No' })
                ],
                spacing: { after: 50 }
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: "Session: " }),
                  new TextRun({ text: item.session })
                ],
                spacing: { after: 100 }
              })
            ])
          ]
        }]
      });

      // Generate and download
      const blob = await Packer.toBlob(doc);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `translation-history-${new Date().toISOString().split('T')[0]}.docx`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Export Complete",
        description: "History exported to Word document",
      });
    } catch (error) {
      console.error('Error exporting DOCX:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export Word document. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      {/* Navigation Header */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-blue-100 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
                <Home className="w-4 h-4 mr-2" />
                Home
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate('/translator')}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-green-600 rounded-lg flex items-center justify-center">
                <Camera className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">Translation History</h1>
                <p className="text-sm text-gray-600">Review your past translations</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-64">
                  <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                    📄 Document Formats
                  </div>
                  <DropdownMenuItem onClick={exportToPDF}>
                    <FileText className="w-4 h-4 mr-2" />
                    <div className="flex flex-col">
                      <span>PDF Document</span>
                      <span className="text-xs text-muted-foreground">Formatted paragraph</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={exportToDOCX}>
                    <FileText className="w-4 h-4 mr-2 text-blue-600" />
                    <div className="flex flex-col">
                      <span>Word Document (.docx)</span>
                      <span className="text-xs text-muted-foreground">Professional format</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={exportToMarkdown}>
                    <FileText className="w-4 h-4 mr-2 text-purple-600" />
                    <div className="flex flex-col">
                      <span>Markdown (.md)</span>
                      <span className="text-xs text-muted-foreground">For documentation</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={exportToTXT}>
                    <FileText className="w-4 h-4 mr-2 text-gray-600" />
                    <div className="flex flex-col">
                      <span>Plain Text (.txt)</span>
                      <span className="text-xs text-muted-foreground">Simple format</span>
                    </div>
                  </DropdownMenuItem>

                  <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2 border-t">
                    📊 Data Formats
                  </div>
                  <DropdownMenuItem onClick={exportToCSV}>
                    <Download className="w-4 h-4 mr-2 text-green-600" />
                    <div className="flex flex-col">
                      <span>CSV Spreadsheet</span>
                      <span className="text-xs text-muted-foreground">For Excel/Sheets</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={exportToJSON}>
                    <Download className="w-4 h-4 mr-2 text-orange-600" />
                    <div className="flex flex-col">
                      <span>JSON Data</span>
                      <span className="text-xs text-muted-foreground">For developers</span>
                    </div>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Search and Filters */}
          <Card className="border-0 shadow-lg mb-8">
            <CardHeader>
              <CardTitle className="text-xl">Search History</CardTitle>
              <CardDescription>Find specific translations or sessions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search translations or sessions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-12"
                />
              </div>
            </CardContent>
          </Card>

          {/* Statistics */}
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Clock className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-800">{statistics.totalTranslations}</p>
                    <p className="text-sm text-gray-600">Total Translations</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <Volume2 className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-800">
                      {statistics.voiceOutputs}
                    </p>
                    <p className="text-sm text-gray-600">Voice Outputs</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-800">
                      {statistics.avgConfidence}%
                    </p>
                    <p className="text-sm text-gray-600">Avg. Confidence</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* History Table */}
          <Card className="border-0 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-xl">Translation Records</CardTitle>
                <CardDescription>
                  Showing {filteredHistory.length} of {historyData.length} translations
                </CardDescription>
              </div>
              {filteredHistory.length > 0 && (
                <Button variant="outline" size="sm" onClick={handleClearAll}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear All
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading history...</p>
                </div>
              ) : !isAuthenticated ? (
                <div className="text-center py-12">
                  <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-800 mb-2">Not Logged In</h3>
                  <p className="text-gray-600 mb-4">
                    Please login to view your translation history
                  </p>
                  <Button onClick={() => navigate('/auth')}>
                    Login / Sign Up
                  </Button>
                </div>
              ) : filteredHistory.length > 0 ? (
                <div className="space-y-4">
                  {filteredHistory.map((item) => (
                    <div key={item.id} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-semibold text-gray-800">{item.translation}</h3>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">
                            {item.confidence}%
                          </Badge>
                          {item.voicePlayed && (
                            <Badge className="bg-green-100 text-green-800">
                              <Volume2 className="w-3 h-3 mr-1" />
                              Voiced
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-sm text-gray-600">
                        <span className="flex items-center space-x-1">
                          <Clock className="w-4 h-4" />
                          <span>{item.timestamp}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Calendar className="w-4 h-4" />
                          <span>{item.session}</span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-800 mb-2">No translations found</h3>
                  <p className="text-gray-600">
                    {searchTerm ? 'Try adjusting your search terms' : 'Start translating to see your history here'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default History;

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";
import { ArrowLeft, TrendingUp, Target, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

// Sample F1-Score data for BIM signs - Replace with your actual test results
const f1ScoreData = [
  { gesture: "A", precision: 0.95, recall: 0.93, f1Score: 0.94 },
  { gesture: "B", precision: 0.92, recall: 0.90, f1Score: 0.91 },
  { gesture: "C", precision: 0.88, recall: 0.87, f1Score: 0.875 },
  { gesture: "D", precision: 0.96, recall: 0.94, f1Score: 0.95 },
  { gesture: "E", precision: 0.89, recall: 0.88, f1Score: 0.885 },
  { gesture: "F", precision: 0.91, recall: 0.90, f1Score: 0.905 },
  { gesture: "G", precision: 0.87, recall: 0.86, f1Score: 0.865 },
  { gesture: "H", precision: 0.93, recall: 0.92, f1Score: 0.925 },
  { gesture: "I", precision: 0.90, recall: 0.89, f1Score: 0.895 },
  { gesture: "J", precision: 0.85, recall: 0.84, f1Score: 0.845 },
  { gesture: "K", precision: 0.94, recall: 0.93, f1Score: 0.935 },
  { gesture: "L", precision: 0.91, recall: 0.90, f1Score: 0.905 },
];

// Overall system metrics
const overallMetrics = [
  { metric: "Accuracy", value: 92.5 },
  { metric: "Precision", value: 91.2 },
  { metric: "Recall", value: 90.5 },
  { metric: "F1-Score", value: 90.8 },
];

// Performance by category
const categoryPerformance = [
  { category: "Alphabet", accuracy: 92.5, f1Score: 90.8, samples: 240 },
  { category: "Numbers", accuracy: 94.2, f1Score: 93.1, samples: 120 },
  { category: "Common Words", accuracy: 89.8, f1Score: 88.5, samples: 180 },
  { category: "Greetings", accuracy: 95.1, f1Score: 94.3, samples: 60 },
];

// Confusion matrix data (simplified for top gestures)
const radarData = f1ScoreData.slice(0, 8).map(d => ({
  gesture: d.gesture,
  score: d.f1Score * 100,
}));

export default function TestingResults() {
  const navigate = useNavigate();

  const avgF1Score = (f1ScoreData.reduce((sum, item) => sum + item.f1Score, 0) / f1ScoreData.length * 100).toFixed(1);
  const avgPrecision = (f1ScoreData.reduce((sum, item) => sum + item.precision, 0) / f1ScoreData.length * 100).toFixed(1);
  const avgRecall = (f1ScoreData.reduce((sum, item) => sum + item.recall, 0) / f1ScoreData.length * 100).toFixed(1);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 dark:from-gray-900 dark:to-gray-800 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <Button
              variant="ghost"
              onClick={() => navigate("/")}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
              Testing Results
            </h1>
            <p className="text-gray-600 dark:text-gray-300 mt-2">
              BIM Sign Language Translator Performance Metrics
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Average F1-Score</CardDescription>
              <CardTitle className="text-3xl text-green-600">{avgF1Score}%</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-green-600">
                <TrendingUp className="mr-1 h-4 w-4" />
                Excellent
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Average Precision</CardDescription>
              <CardTitle className="text-3xl text-blue-600">{avgPrecision}%</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-blue-600">
                <Target className="mr-1 h-4 w-4" />
                High Accuracy
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Average Recall</CardDescription>
              <CardTitle className="text-3xl text-purple-600">{avgRecall}%</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-purple-600">
                <CheckCircle2 className="mr-1 h-4 w-4" />
                Good Coverage
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Test Samples</CardDescription>
              <CardTitle className="text-3xl text-orange-600">600</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-orange-600">
                <AlertCircle className="mr-1 h-4 w-4" />
                Comprehensive
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <Tabs defaultValue="f1scores" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="f1scores">F1-Scores by Gesture</TabsTrigger>
            <TabsTrigger value="metrics">Precision vs Recall</TabsTrigger>
            <TabsTrigger value="categories">Category Performance</TabsTrigger>
            <TabsTrigger value="radar">Radar Chart</TabsTrigger>
          </TabsList>

          {/* F1-Scores Bar Chart */}
          <TabsContent value="f1scores" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>F1-Score by Gesture</CardTitle>
                <CardDescription>
                  F1-Score measures the balance between precision and recall for each BIM sign
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={f1ScoreData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="gesture" />
                    <YAxis domain={[0, 1]} tickFormatter={(value) => `${(value * 100).toFixed(0)}%`} />
                    <Tooltip
                      formatter={(value: number) => `${(value * 100).toFixed(1)}%`}
                      labelFormatter={(label) => `Gesture: ${label}`}
                    />
                    <Legend />
                    <Bar dataKey="f1Score" fill="#10b981" name="F1-Score" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Precision vs Recall Line Chart */}
          <TabsContent value="metrics" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Precision vs Recall by Gesture</CardTitle>
                <CardDescription>
                  Comparison of precision (accuracy of positive predictions) and recall (coverage of actual positives)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={f1ScoreData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="gesture" />
                    <YAxis domain={[0.8, 1]} tickFormatter={(value) => `${(value * 100).toFixed(0)}%`} />
                    <Tooltip
                      formatter={(value: number) => `${(value * 100).toFixed(1)}%`}
                      labelFormatter={(label) => `Gesture: ${label}`}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="precision" stroke="#3b82f6" strokeWidth={2} name="Precision" />
                    <Line type="monotone" dataKey="recall" stroke="#8b5cf6" strokeWidth={2} name="Recall" />
                    <Line type="monotone" dataKey="f1Score" stroke="#10b981" strokeWidth={2} name="F1-Score" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Category Performance */}
          <TabsContent value="categories" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Performance by Category</CardTitle>
                <CardDescription>
                  System performance across different sign language categories
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={categoryPerformance}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="category" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
                    <Legend />
                    <Bar dataKey="accuracy" fill="#3b82f6" name="Accuracy %" />
                    <Bar dataKey="f1Score" fill="#10b981" name="F1-Score %" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Table */}
            <Card>
              <CardHeader>
                <CardTitle>Detailed Category Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">Category</th>
                        <th className="text-right p-2">Accuracy</th>
                        <th className="text-right p-2">F1-Score</th>
                        <th className="text-right p-2">Test Samples</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categoryPerformance.map((cat) => (
                        <tr key={cat.category} className="border-b">
                          <td className="p-2 font-medium">{cat.category}</td>
                          <td className="text-right p-2">{cat.accuracy.toFixed(1)}%</td>
                          <td className="text-right p-2">{cat.f1Score.toFixed(1)}%</td>
                          <td className="text-right p-2">{cat.samples}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Radar Chart */}
          <TabsContent value="radar" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>F1-Score Radar Chart</CardTitle>
                <CardDescription>
                  Visual comparison of F1-scores across gestures
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="gesture" />
                    <PolarRadiusAxis domain={[0, 100]} />
                    <Radar name="F1-Score %" dataKey="score" stroke="#10b981" fill="#10b981" fillOpacity={0.6} />
                    <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Detailed Metrics Table */}
        <Card>
          <CardHeader>
            <CardTitle>Detailed Gesture Metrics</CardTitle>
            <CardDescription>Complete performance breakdown for each gesture</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Gesture</th>
                    <th className="text-right p-2">Precision</th>
                    <th className="text-right p-2">Recall</th>
                    <th className="text-right p-2">F1-Score</th>
                    <th className="text-center p-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {f1ScoreData.map((item) => (
                    <tr key={item.gesture} className="border-b hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="p-2 font-medium">{item.gesture}</td>
                      <td className="text-right p-2">{(item.precision * 100).toFixed(1)}%</td>
                      <td className="text-right p-2">{(item.recall * 100).toFixed(1)}%</td>
                      <td className="text-right p-2 font-bold text-green-600">{(item.f1Score * 100).toFixed(1)}%</td>
                      <td className="text-center p-2">
                        {item.f1Score >= 0.9 ? (
                          <span className="text-green-600">✓ Excellent</span>
                        ) : item.f1Score >= 0.85 ? (
                          <span className="text-blue-600">✓ Good</span>
                        ) : (
                          <span className="text-orange-600">⚠ Fair</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

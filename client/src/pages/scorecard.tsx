import { useState } from 'react';
import { ArrowLeft, Plus, Minus, Target, TrendingUp, Award, Flag } from 'lucide-react';

export default function Scorecard() {
  const [currentHole, setCurrentHole] = useState(1);
  const [scores, setScores] = useState<Record<number, number>>({});
  const [putts, setPutts] = useState<Record<number, number>>({});
  const [fairwayHits, setFairwayHits] = useState<Record<number, boolean>>({});
  const [greensInRegulation, setGreensInRegulation] = useState<Record<number, boolean>>({});

  const courseData = [
    { hole: 1, par: 4, yardage: 382, handicap: 7 },
    { hole: 2, par: 3, yardage: 165, handicap: 15 },
    { hole: 3, par: 5, yardage: 485, handicap: 3 },
    { hole: 4, par: 4, yardage: 398, handicap: 9 },
    { hole: 5, par: 4, yardage: 421, handicap: 1 },
    { hole: 6, par: 3, yardage: 187, handicap: 13 },
    { hole: 7, par: 4, yardage: 445, handicap: 5 },
    { hole: 8, par: 5, yardage: 512, handicap: 11 },
    { hole: 9, par: 4, yardage: 367, handicap: 17 },
    { hole: 10, par: 4, yardage: 415, handicap: 2 },
    { hole: 11, par: 3, yardage: 192, handicap: 14 },
    { hole: 12, par: 5, yardage: 528, handicap: 4 },
    { hole: 13, par: 4, yardage: 389, handicap: 8 },
    { hole: 14, par: 4, yardage: 434, handicap: 6 },
    { hole: 15, par: 3, yardage: 178, handicap: 16 },
    { hole: 16, par: 4, yardage: 402, handicap: 10 },
    { hole: 17, par: 5, yardage: 495, handicap: 12 },
    { hole: 18, par: 4, yardage: 416, handicap: 18 }
  ];

  const getTotalScore = () => {
    return Object.values(scores).reduce((sum, score) => sum + score, 0);
  };

  const getTotalPar = () => {
    return courseData.reduce((sum, hole) => sum + hole.par, 0);
  };

  const getScoreToPar = () => {
    const total = getTotalScore();
    const par = getTotalPar();
    return total - par;
  };

  const updateScore = (hole: number, delta: number) => {
    setScores(prev => ({
      ...prev,
      [hole]: Math.max(1, (prev[hole] || courseData[hole - 1].par) + delta)
    }));
  };

  const updatePutts = (hole: number, delta: number) => {
    setPutts(prev => ({
      ...prev,
      [hole]: Math.max(0, (prev[hole] || 2) + delta)
    }));
  };

  const toggleFairway = (hole: number) => {
    setFairwayHits(prev => ({
      ...prev,
      [hole]: !prev[hole]
    }));
  };

  const toggleGIR = (hole: number) => {
    setGreensInRegulation(prev => ({
      ...prev,
      [hole]: !prev[hole]
    }));
  };

  const currentHoleData = courseData[currentHole - 1];

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen">
      {/* Instagram-style Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => window.location.href = '/'}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <ArrowLeft className="h-6 w-6 text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gradient">CaddyShack Scorecard</h1>
          </div>
          <div className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-bold">
            Hole {currentHole}/18
          </div>
        </div>
      </div>

      {/* Score Summary */}
      <div className="p-4">
        <div className="feed-card p-4 mb-4">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-gradient">{getTotalScore()}</div>
              <div className="text-sm text-gray-500">Total Score</div>
            </div>
            <div>
              <div className={`text-2xl font-bold ${
                getScoreToPar() < 0 ? 'text-green-600' : 
                getScoreToPar() > 0 ? 'text-red-600' : 'text-gray-900'
              }`}>
                {getScoreToPar() > 0 ? '+' : ''}{getScoreToPar()}
              </div>
              <div className="text-sm text-gray-500">To Par</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-gradient">{Object.keys(scores).length}</div>
              <div className="text-sm text-gray-500">Holes Played</div>
            </div>
          </div>
        </div>

        {/* Current Hole */}
        <div className="feed-card p-4 mb-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold">Hole {currentHole}</h2>
              <div className="flex items-center space-x-4 text-sm text-gray-600">
                <span>Par {currentHoleData.par}</span>
                <span>{currentHoleData.yardage} yards</span>
                <span>HCP {currentHoleData.handicap}</span>
              </div>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentHole(Math.max(1, currentHole - 1))}
                disabled={currentHole === 1}
                className="p-2 rounded-lg bg-gray-100 disabled:opacity-50"
                data-testid="button-prev-hole"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                onClick={() => setCurrentHole(Math.min(18, currentHole + 1))}
                disabled={currentHole === 18}
                className="p-2 rounded-lg bg-gray-100 disabled:opacity-50"
                data-testid="button-next-hole"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Score Entry */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Score
              </label>
              <div className="flex items-center justify-center space-x-4">
                <button
                  onClick={() => updateScore(currentHole, -1)}
                  className="p-3 rounded-full bg-red-100 text-red-600 hover:bg-red-200"
                  data-testid="button-decrease-score"
                >
                  <Minus className="h-5 w-5" />
                </button>
                <div className="text-3xl font-bold w-16 text-center">
                  {scores[currentHole] || currentHoleData.par}
                </div>
                <button
                  onClick={() => updateScore(currentHole, 1)}
                  className="p-3 rounded-full bg-green-100 text-green-600 hover:bg-green-200"
                  data-testid="button-increase-score"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Putts
              </label>
              <div className="flex items-center justify-center space-x-4">
                <button
                  onClick={() => updatePutts(currentHole, -1)}
                  className="p-2 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200"
                  data-testid="button-decrease-putts"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <div className="text-xl font-bold w-12 text-center">
                  {putts[currentHole] || 2}
                </div>
                <button
                  onClick={() => updatePutts(currentHole, 1)}
                  className="p-2 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200"
                  data-testid="button-increase-putts"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => toggleFairway(currentHole)}
                className={`p-3 rounded-xl border-2 transition-colors ${
                  fairwayHits[currentHole]
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-gray-300 bg-white text-gray-500'
                }`}
                data-testid="button-fairway"
              >
                <Target className="h-5 w-5 mx-auto mb-1" />
                <span className="text-sm font-medium">Fairway</span>
              </button>
              
              <button
                onClick={() => toggleGIR(currentHole)}
                className={`p-3 rounded-xl border-2 transition-colors ${
                  greensInRegulation[currentHole]
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-gray-300 bg-white text-gray-500'
                }`}
                data-testid="button-gir"
              >
                <Flag className="h-5 w-5 mx-auto mb-1" />
                <span className="text-sm font-medium">GIR</span>
              </button>
            </div>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="feed-card p-4">
          <h3 className="text-lg font-bold mb-3">Round Stats</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-lg font-bold text-blue-600">
                {Object.values(fairwayHits).filter(Boolean).length}/{Object.keys(fairwayHits).length}
              </div>
              <div className="text-sm text-gray-500">Fairways Hit</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-green-600">
                {Object.values(greensInRegulation).filter(Boolean).length}/{Object.keys(greensInRegulation).length}
              </div>
              <div className="text-sm text-gray-500">Greens in Regulation</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-purple-600">
                {Object.values(putts).reduce((sum, p) => sum + p, 0)}
              </div>
              <div className="text-sm text-gray-500">Total Putts</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-orange-600">
                {(Object.values(putts).reduce((sum, p) => sum + p, 0) / Object.keys(putts).length).toFixed(1)}
              </div>
              <div className="text-sm text-gray-500">Avg Putts/Hole</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action */}
      <div className="fixed bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200 pb-safe">
        <div className="p-4">
          <button 
            className="w-full btn-gradient py-4 text-lg font-bold"
            data-testid="button-finish-round"
          >
            🏆 Finish Round & Share
          </button>
        </div>
      </div>
    </div>
  );
}
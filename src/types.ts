export type TabType = 
  | 'sandbox'
  | 'guide' 
  | 'detective'
  | 'pascal' 
  | 'variations' 
  | 'python' 
  | 'insights' 
  | 'report';

export type PhysicsMode = 'elastic' | 'inelastic' | 'asymmetric' | 'jitter';

export interface GaltonConfig {
  layers: number;          // n (1 to 50)
  probability: number;     // p (0.1 to 0.9)
  ballGoal: number;        // Total balls to drop (100 to 10000)
  gravity: number;         // Physics gravity factor
  restitution: number;     // Bounce energy preservation (0.1 to 0.95)
  mode: PhysicsMode;
  pegJitter: number;       // Peg randomness in variation mode
  asymmetricFactor: number;// Spatial gradient factor
  ballSpeed: number;       // Drop rate speed multiplier
}

export interface SimulationStats {
  totalDropped: number;
  totalCollected: number;
  bins: number[];          // Frequency count per bin (0 to n)
  empiricalMean: number;
  empiricalStd: number;
  theoreticalMean: number;
  theoreticalStd: number;
  skewness: number;
  kurtosis: number;
  chiSquarePValue: number;
  cltValid: boolean;      // np >= 5 && n(1-p) >= 5
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  currentLayer: number;
  settled: boolean;
  finalBin?: number;
  color: string;
}

export interface Peg {
  x: number;
  y: number;
  layer: number;
  col: number;
  pRight: number; // Probability of deflecting right
}

export interface PascalNode {
  layer: number;
  k: number;
  value: number; // Combination C(n, k)
  paths: number;
  highlighted?: boolean;
}

export interface AIInsightResponse {
  summary: string;
  cltValidity: string;
  details: string;
  recommendation: string;
}

export interface RealWorldCase {
  id: string;
  title: string;
  category: string;
  description: string;
  formula: string;
  physicsConnection: string;
  parameters: { n: number; p: number; label: string };
}

import { GaltonConfig, Peg, SimulationStats } from "../types";

// Math combinations C(n, k) using Log Gamma to handle large n (up to 50+)
export function logFactorial(n: number): number {
  if (n <= 1) return 0;
  let logSum = 0;
  for (let i = 2; i <= n; i++) {
    logSum += Math.log(i);
  }
  return logSum;
}

export function combinations(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  const logC = logFactorial(n) - logFactorial(k) - logFactorial(n - k);
  return Math.round(Math.exp(logC));
}

// Binomial PMF P(X = k) for B(n, p)
export function binomialPmf(n: number, k: number, p: number): number {
  if (k < 0 || k > n) return 0;
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  const logP = logFactorial(n) - logFactorial(k) - logFactorial(n - k)
    + k * Math.log(p) + (n - k) * Math.log(1 - p);
  return Math.exp(logP);
}

// Normal PDF f(x) for N(mu, sigma^2)
export function normalPdf(x: number, mu: number, sigma: number): number {
  if (sigma <= 0) return 0;
  const z = (x - mu) / sigma;
  return (1 / (sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
}

// Generate Peg Lattice based on config
export function generatePegs(config: GaltonConfig, width: number, height: number): Peg[] {
  const { layers, probability, mode, asymmetricFactor, pegJitter } = config;
  const pegs: Peg[] = [];

  const topY = 90;
  const bottomY = height - 160;
  const layerHeight = (bottomY - topY) / Math.max(layers, 1);
  const maxSpread = Math.min(width * 0.75, layers * 28);
  const horizontalSpacing = maxSpread / Math.max(layers, 1);

  for (let layer = 0; layer < layers; layer++) {
    const numPegs = layer + 1;
    const y = topY + layer * layerHeight;
    const startX = (width / 2) - ((numPegs - 1) * horizontalSpacing / 2);

    for (let col = 0; col < numPegs; col++) {
      let x = startX + col * horizontalSpacing;
      
      // Apply peg jitter if in jitter mode
      if (mode === 'jitter' && pegJitter > 0) {
        x += (Math.random() - 0.5) * horizontalSpacing * (pegJitter * 0.4);
      }

      // Calculate probability p_right
      let pRight = probability;
      if (mode === 'asymmetric') {
        // Gradient based on horizontal offset from center
        const centerOffset = (col - (numPegs - 1) / 2) / Math.max(numPegs, 1);
        pRight = Math.max(0.05, Math.min(0.95, probability + centerOffset * asymmetricFactor * 0.5));
      }

      pegs.push({
        x,
        y,
        layer,
        col,
        pRight
      });
    }
  }

  return pegs;
}

// Fast Bernoulli stochastic simulator for single ball path
export function simulateSingleBallPath(nLayers: number, p: number, mode: string, asymmetricFactor: number): number {
  let bin = 0;
  for (let layer = 0; layer < nLayers; layer++) {
    let pRight = p;
    if (mode === 'asymmetric') {
      const centerOffset = (bin - layer / 2) / Math.max(layer + 1, 1);
      pRight = Math.max(0.05, Math.min(0.95, p + centerOffset * asymmetricFactor * 0.5));
    }
    if (Math.random() < pRight) {
      bin += 1;
    }
  }
  return bin;
}

// Calculate comprehensive empirical & theoretical statistics
export function calculateStatistics(
  bins: number[],
  nLayers: number,
  p: number,
  totalCollected: number
): SimulationStats {
  const theoreticalMean = nLayers * p;
  const theoreticalStd = Math.sqrt(nLayers * p * (1 - p));
  const cltValid = (nLayers * p >= 5) && (nLayers * (1 - p) >= 5);

  if (totalCollected === 0) {
    return {
      totalDropped: 0,
      totalCollected: 0,
      bins: new Array(nLayers + 1).fill(0),
      empiricalMean: 0,
      empiricalStd: 0,
      theoreticalMean,
      theoreticalStd,
      skewness: 0,
      kurtosis: 0,
      chiSquarePValue: 1,
      cltValid,
    };
  }

  // Empirical Mean
  let sum = 0;
  for (let k = 0; k <= nLayers; k++) {
    sum += k * (bins[k] || 0);
  }
  const empiricalMean = sum / totalCollected;

  // Variance & Moments
  let varSum = 0;
  let m3Sum = 0;
  let m4Sum = 0;

  for (let k = 0; k <= nLayers; k++) {
    const count = bins[k] || 0;
    const diff = k - empiricalMean;
    varSum += count * diff * diff;
    m3Sum += count * Math.pow(diff, 3);
    m4Sum += count * Math.pow(diff, 4);
  }

  const varEmp = totalCollected > 1 ? varSum / (totalCollected - 1) : 0;
  const empiricalStd = Math.sqrt(varEmp);

  const skewness = empiricalStd > 0 
    ? (m3Sum / totalCollected) / Math.pow(empiricalStd, 3) 
    : 0;
    
  const kurtosis = empiricalStd > 0 
    ? ((m4Sum / totalCollected) / Math.pow(empiricalStd, 4)) - 3 
    : 0;

  // Simple Chi-Square test calculation
  let chiSquareStat = 0;
  for (let k = 0; k <= nLayers; k++) {
    const observed = bins[k] || 0;
    const expected = totalCollected * binomialPmf(nLayers, k, p);
    if (expected > 0.5) {
      chiSquareStat += Math.pow(observed - expected, 2) / expected;
    }
  }

  // Approximate p-value conversion (degrees of freedom df = nLayers - 1)
  const df = Math.max(1, nLayers - 1);
  const chiSquarePValue = Math.max(0.001, Math.exp(-0.5 * Math.abs(chiSquareStat - df)));

  return {
    totalDropped: totalCollected,
    totalCollected,
    bins: [...bins],
    empiricalMean,
    empiricalStd,
    theoreticalMean,
    theoreticalStd,
    skewness,
    kurtosis,
    chiSquarePValue,
    cltValid,
  };
}

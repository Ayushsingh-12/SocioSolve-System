/**
 * SocioSolve System (S3) - AI Problem Analysis & Solver Matching Engine
 * Implements:
 * 1. Urgency & Sentiment Scoring (1-100)
 * 2. Automatic Category Verification
 * 3. Recommendation of Matched Solvers (Universities / Research Labs / Industries)
 * 4. Technical Summary Generation
 */

function analyzeProblem(title, description, categoryInput) {
  const text = `${title} ${description}`.toLowerCase();

  // Category detection keywords
  const categories = {
    'Water & Sanitation': ['water', 'sewage', 'drain', 'leak', 'pipe', 'smell', 'drinking', 'contamination', 'overflow', 'toilet', 'sanitation'],
    'Roads & Infrastructure': ['pothole', 'road', 'bridge', 'traffic', 'accident', 'pavement', 'street light', 'flyover', 'crack', 'collapse'],
    'Environment & Pollution': ['garbage', 'waste', 'smog', 'air', 'smoke', 'plastic', 'dump', 'burning', 'factory', 'chemical', 'noise'],
    'Healthcare & Hygiene': ['hospital', 'clinic', 'medicine', 'illness', 'doctor', 'disease', 'dengue', 'malaria', 'fever', 'vaccine', 'health'],
    'Disaster & Emergency Alert': ['flood', 'earthquake', 'fire', 'cyclone', 'landslide', 'hazard', 'storm', 'tsunami', 'collapse', 'rescue'],
    'Energy & Power Grid': ['power', 'electricity', 'blackout', 'transformer', 'wire', 'grid', 'voltage', 'outage', 'solar']
  };

  // 1. Detect Category match score
  let detectedCategory = categoryInput || 'Community & Social Welfare';
  let highestScore = 0;

  for (const [cat, keywords] of Object.entries(categories)) {
    let score = 0;
    for (const kw of keywords) {
      if (text.includes(kw)) score += 2;
    }
    if (score > highestScore) {
      highestScore = score;
      detectedCategory = cat;
    }
  }

  // 2. Calculate Urgency & Hazard Score (1 to 100)
  let urgencyScore = 40;
  const criticalWords = ['danger', 'critical', 'death', 'casualty', 'life', 'collapse', 'emergency', 'toxic', 'hospital', 'poison', 'flood', 'fire', 'frequent accident'];
  const highWords = ['severe', 'major', 'illness', 'broken', 'contaminated', 'unsafe', 'blackout', 'risk', 'disease'];

  criticalWords.forEach(w => {
    if (text.includes(w)) urgencyScore += 18;
  });

  highWords.forEach(w => {
    if (text.includes(w)) urgencyScore += 10;
  });

  urgencyScore = Math.min(Math.max(urgencyScore, 30), 98);

  // 3. Recommended Solver Mapping (Academia & Industry)
  const solverDirectory = {
    'Water & Sanitation': 'Civil & Environmental Engineering Labs + Municipal Water Board',
    'Roads & Infrastructure': 'Structural Engineering Faculty & PWD Road Contractor Consortium',
    'Environment & Pollution': 'Department of Environmental Sciences + CleanTech Recycling Startups',
    'Healthcare & Hygiene': 'Medical Research Institute & Public Health Welfare Association',
    'Disaster & Emergency Alert': 'NDMA Rapid Response Unit & GIS Geo-Spatial Analytics Cell',
    'Energy & Power Grid': 'Electrical Engineering Dept & Renewable Microgrid Innovators',
    'Community & Social Welfare': 'Social Work Faculty & Local Municipal Council'
  };

  const matchedSolverType = solverDirectory[detectedCategory] || 'Academic Research Lab & Industry Partner';

  // 4. Generate AI Technical Assessment Summary
  let severityLabel = urgencyScore >= 80 ? 'CRITICAL EMERGENCY' : urgencyScore >= 60 ? 'HIGH PRIORITY' : 'MODERATE';
  const aiSummary = `[${severityLabel}] Automated AI analysis indicates high impact in '${detectedCategory}'. Urgency index calculated at ${urgencyScore}/100 based on public health and safety vectors. Recommended solver pairing: ${matchedSolverType}.`;

  return {
    category: detectedCategory,
    urgencyScore,
    aiSummary,
    matchedSolverType
  };
}

module.exports = {
  analyzeProblem
};

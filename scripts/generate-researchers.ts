/**
 * Generates src/data/researchers.json: ~40 invented researchers for the Researcher section.
 * Run with `npx tsx scripts/generate-researchers.ts`. Dates are written relative to AS_OF; the
 * loader shifts them to "today" so the feed always looks live. Everything here is made up.
 */
import { writeFileSync } from "node:fs";

const AS_OF = new Date("2026-12-08T09:00:00Z");
const day = 86_400_000;
const ago = (d: number, h = 3) => new Date(AS_OF.getTime() - d * day - h * 3_600_000).toISOString();

type Area = "llm" | "robotics" | "cv" | "bio" | "materials";
type Kind = "university" | "private_lab" | "big_tech_lab";
type Arch = "hot_founder" | "hot_connect" | "warm" | "warm_decay" | "cool" | "quiet";

const AFF: Record<string, { name: string; type: Kind; short: string }> = {
  nus: { name: "National University of Singapore", type: "university", short: "NUS" },
  ntu: { name: "Nanyang Technological University", type: "university", short: "NTU" },
  astar: { name: "A*STAR Institute for Infocomm Research", type: "university", short: "A*STAR" },
  unsw: { name: "UNSW Sydney", type: "university", short: "UNSW" },
  unimelb: { name: "University of Melbourne", type: "university", short: "U Melbourne" },
  anu: { name: "Australian National University", type: "university", short: "ANU" },
  usyd: { name: "University of Sydney", type: "university", short: "U Sydney" },
  iisc: { name: "Indian Institute of Science", type: "university", short: "IISc" },
  auckland: { name: "University of Auckland", type: "university", short: "U Auckland" },
  stanford: { name: "Stanford University", type: "university", short: "Stanford" },
  chula: { name: "Chulalongkorn University", type: "university", short: "Chulalongkorn" },
  sea: { name: "Sea AI Lab", type: "private_lab", short: "Sea AI Lab" },
  harrison: { name: "Harrison.ai", type: "private_lab", short: "Harrison.ai" },
  vinai: { name: "VinAI Research", type: "private_lab", short: "VinAI" },
  aisg: { name: "AI Singapore", type: "private_lab", short: "AI Singapore" },
  deepmind: { name: "Google DeepMind", type: "big_tech_lab", short: "DeepMind" },
  msra: { name: "Microsoft Research Asia", type: "big_tech_lab", short: "MSR Asia" },
  fair: { name: "Meta FAIR", type: "big_tech_lab", short: "Meta FAIR" },
  nvidia: { name: "NVIDIA Research", type: "big_tech_lab", short: "NVIDIA Research" },
  bytedance: { name: "ByteDance Research", type: "big_tech_lab", short: "ByteDance Research" },
  amazon: { name: "Amazon Science", type: "big_tech_lab", short: "Amazon Science" },
};

const FIELDS: Record<Area, string[]> = {
  llm: ["LLM reasoning", "Retrieval-augmented generation", "Multilingual LLMs for SEA languages", "LLM agents and tool use", "Efficient LLM inference"],
  robotics: ["Robot manipulation", "Legged locomotion", "Sim-to-real transfer", "Agricultural robotics"],
  cv: ["3D scene reconstruction", "Medical image segmentation", "Video understanding", "Satellite imagery analysis"],
  bio: ["Protein design", "Single-cell genomics", "Drug-target interaction", "Antibody design with ML"],
  materials: ["Battery materials discovery", "Perovskite solar cells", "Generative models for crystals", "Catalyst design"],
};

const SUMMARY: Record<string, string> = {
  "LLM reasoning": "Works on getting language models to solve multi-step problems reliably instead of guessing. Their methods cut reasoning errors on maths and coding tasks without needing a bigger model.",
  "Retrieval-augmented generation": "Builds systems that let AI models look things up in company documents before answering. The goal is answers that cite sources and stay accurate as the documents change.",
  "Multilingual LLMs for SEA languages": "Trains language models that work well in Bahasa, Thai, Vietnamese and Tagalog, where most models are weak. Their open datasets are used by several regional AI teams.",
  "LLM agents and tool use": "Researches AI agents that can use software tools, browse and complete tasks on their own. Focuses on making those agents dependable enough for real business workflows.",
  "Efficient LLM inference": "Makes large AI models cheaper and faster to run, so they fit on smaller chips and phones. Their compression techniques cut serving costs several times over.",
  "Robot manipulation": "Teaches robot arms to pick up and handle unfamiliar objects, like a person sorting a messy bin. Their work reduces how much each new task has to be programmed by hand.",
  "Legged locomotion": "Builds control software that lets four-legged and humanoid robots walk over rough ground. Their robots learn in simulation and then work on real terrain.",
  "Sim-to-real transfer": "Trains robots in realistic simulations so they work in the real world on the first try. This cuts the time and cost of collecting real robot data.",
  "Agricultural robotics": "Develops robots that monitor and harvest crops in farms and greenhouses. Their systems spot ripe produce and plant disease from camera images.",
  "3D scene reconstruction": "Turns ordinary photos and video into detailed 3D models of rooms, buildings and streets. Useful for construction, mapping and AR without special scanners.",
  "Medical image segmentation": "Builds AI that outlines organs and tumours on CT and MRI scans automatically. Their models are being trialled in hospital radiology workflows.",
  "Video understanding": "Creates AI that can follow what is happening in long videos and answer questions about it. Applications range from retail analytics to content moderation.",
  "Satellite imagery analysis": "Uses AI on satellite images to track crops, floods, shipping and construction. Their models work across the cloudy, tropical conditions common in Southeast Asia.",
  "Protein design": "Uses AI to design new proteins that do specific jobs, like binding a disease target. This can shorten early drug discovery from years to months.",
  "Single-cell genomics": "Builds models that read gene activity cell by cell to find what goes wrong in disease. Their tools help biotech teams pick better drug targets.",
  "Drug-target interaction": "Predicts which drug molecules will stick to which disease proteins before anything is made in a lab. Cuts the number of costly experiments needed.",
  "Antibody design with ML": "Designs antibody drugs with machine learning instead of slow lab screening. Their models suggest candidates that bind better and are easier to manufacture.",
  "Battery materials discovery": "Uses AI to find new battery materials that charge faster and last longer. Their screening pipeline has already flagged candidates now being tested in the lab.",
  "Perovskite solar cells": "Works on a new class of cheaper solar cell materials and how to make them last outdoors. Their stability results are among the best reported.",
  "Generative models for crystals": "Builds AI that invents new crystal structures with target properties, like a search engine for materials that don't exist yet.",
  "Catalyst design": "Designs catalysts with AI to make chemical production cleaner, including green hydrogen. Their models cut the number of lab trials needed.",
};

const PAPERS: Record<string, string[]> = {
  "LLM reasoning": ["Verifier-Guided Search for Multi-Step Reasoning", "When Do Small Models Reason? Scaling Laws for Chain-of-Thought", "Self-Correcting Decoding for Program Synthesis"],
  "Retrieval-augmented generation": ["Freshness-Aware Retrieval for Enterprise Question Answering", "Citations That Hold Up: Evaluating Grounded Generation", "Hybrid Sparse-Dense Retrieval at Scale"],
  "Multilingual LLMs for SEA languages": ["SEA-Instruct: Instruction Tuning for Southeast Asian Languages", "Tokenizer Fairness Across Low-Resource Scripts", "Code-Switching Benchmarks for Malay and Indonesian"],
  "LLM agents and tool use": ["Planning with Tools: Reliable Agents for Spreadsheet Workflows", "AgentBench-APAC: Evaluating Agents on Regional Apps", "Recovering From Tool Errors in Long-Horizon Agents"],
  "Efficient LLM inference": ["Four-Bit Without Regret: Outlier-Aware Quantisation", "Speculative Decoding on Edge NPUs", "Sparse Attention Kernels for Long Contexts"],
  "Robot manipulation": ["Grasping the Unseen: Category-Level Manipulation from Few Demos", "Tactile Feedback for Deformable Object Handling", "Language-Conditioned Bin Picking"],
  "Legged locomotion": ["Terrain-Aware Gait Adaptation for Quadrupeds", "Learning Humanoid Balance from Motion Capture", "Rough-Terrain Locomotion with Proprioception Only"],
  "Sim-to-real transfer": ["Domain Randomisation Done Right", "Closing the Reality Gap with Learned Simulators", "Zero-Shot Transfer for Mobile Manipulators"],
  "Agricultural robotics": ["Ripeness Detection for Robotic Strawberry Harvesting", "Low-Cost Greenhouse Monitoring Robots", "Plant Disease Spotting from Drone Imagery"],
  "3D scene reconstruction": ["Gaussian Splatting for Large Outdoor Scenes", "Phone-Video to BIM: Reconstruction for Construction Sites", "Dynamic Scene Capture from Sparse Views"],
  "Medical image segmentation": ["Universal Organ Segmentation Across CT Scanners", "Label-Efficient Tumour Segmentation with Foundation Models", "Uncertainty Maps for Radiology AI"],
  "Video understanding": ["Long-Video Question Answering with Memory Tokens", "Temporal Grounding for Retail Footage", "Efficient Action Recognition on Edge Cameras"],
  "Satellite imagery analysis": ["Cloud-Robust Crop Mapping for the Tropics", "Flood Extent Mapping from SAR in Southeast Asia", "Tracking Port Activity from Space"],
  "Protein design": ["Diffusion Models for De Novo Binder Design", "Designing Enzymes with Inverse Folding", "Scoring Designed Proteins Before the Wet Lab"],
  "Single-cell genomics": ["A Foundation Model for Single-Cell Transcriptomes", "Finding Drug Targets in Tumour Microenvironments", "Batch-Effect-Free Atlas Integration"],
  "Drug-target interaction": ["Structure-Aware Binding Affinity Prediction", "Few-Shot Virtual Screening for Rare Targets", "Benchmarking DTI Models on Unseen Proteins"],
  "Antibody design with ML": ["Language Models for Antibody Affinity Maturation", "Developability-Aware Antibody Generation", "Epitope-Conditioned Antibody Design"],
  "Battery materials discovery": ["High-Throughput Screening of Solid Electrolytes", "Active Learning for Fast-Charging Cathodes", "Sodium-Ion Anodes Found by Graph Networks"],
  "Perovskite solar cells": ["Moisture-Stable Perovskite Films for Tropical Climates", "Scalable Coating of Perovskite Modules", "Defect Passivation for 1,000-Hour Stability"],
  "Generative models for crystals": ["CrystalDiff: Generating Stable Inorganic Crystals", "Property-Conditioned Materials Generation", "Symmetry-Aware Generative Models for Materials"],
  "Catalyst design": ["ML-Guided Discovery of Water-Splitting Catalysts", "Adsorption Energy Prediction with Equivariant Networks", "Cheaper Catalysts for Green Ammonia"],
};

const VENUES: Record<Area, string[]> = {
  llm: ["NeurIPS", "ICLR", "ACL", "EMNLP"],
  robotics: ["CoRL", "ICRA", "RSS", "IROS"],
  cv: ["CVPR", "ICCV", "MICCAI", "ECCV"],
  bio: ["Nature Methods", "ICML", "Bioinformatics", "Cell Systems"],
  materials: ["Nature Materials", "npj Computational Materials", "NeurIPS", "Joule"],
};

const FIRMS = {
  antler: { firm: "Antler", stage: "pre_seed", people: ["Magnus Grimeland", "Jussi Salovaara", "Ollie Chen"] },
  ef: { firm: "Entrepreneur First", stage: "pre_seed", people: ["Ashwin Ravi", "Hannah Ng", "Isabel Reid"] },
  iterative: { firm: "Iterative", stage: "pre_seed", people: ["Hsu Ken Ooi", "Brian Ma"] },
  blackbird: { firm: "Blackbird", stage: "seed", people: ["Samantha Wong", "Rick Baker", "Niki Scevak"] },
  squarepeg: { firm: "Square Peg", stage: "seed", people: ["Piruze Sabuncu", "Tushar Roy"] },
  airtree: { firm: "AirTree", stage: "seed", people: ["Elicia McDonald", "Jackie Vullinghs"] },
  mainseq: { firm: "Main Sequence", stage: "seed", people: ["Phil Morle", "Mike Zimmerman"] },
  wavemaker: { firm: "Wavemaker Partners", stage: "seed", people: ["Paul Santos", "Ellen Su"] },
  insignia: { firm: "Insignia Ventures", stage: "seed", people: ["Yinglan Tan", "Peng Ong"] },
  peakxv: { firm: "Peak XV Partners", stage: "series_a", people: ["Shailesh Lakhani", "Abheek Anand"] },
  vertex: { firm: "Vertex Ventures SEA & India", stage: "series_a", people: ["Chua Kee Lock", "Gina Heng"] },
  jungle: { firm: "Jungle Ventures", stage: "series_a", people: ["Amit Anand", "David Gowdey"] },
  temasek: { firm: "Temasek", stage: "growth", people: ["Rohit Sipahimalani"] },
  angel: { firm: "Angel investor", stage: "angel", people: ["Leo Seow", "Taryn Lim", "Arvind Shah", "Kelly Ross"] },
} as const;
type FirmKey = keyof typeof FIRMS;

interface Spec {
  name: string;
  country: string;
  aff: keyof typeof AFF;
  title: string;
  area: Area;
  fields: [number, number?];
  arch: Arch;
  nexus: string;
  coauthors?: string[];
  firms?: FirmKey[];
  accel?: string;
  x?: boolean;
  photo?: boolean;
}

const SPECS: Spec[] = [
  // Team forming pair 1: NUS LLM reasoning group
  { name: "Wei Jie Tan", country: "Singapore", aff: "nus", title: "Research Fellow", area: "llm", fields: [0, 3], arch: "hot_founder", nexus: "PhD NUS, ex-intern at DeepMind", coauthors: ["Hui Min Lim", "Rajesh Iyer"], firms: ["ef", "antler", "angel", "blackbird"], accel: "Entrepreneur First SG cohort", x: true, photo: true },
  { name: "Hui Min Lim", country: "Singapore", aff: "nus", title: "PhD Candidate", area: "llm", fields: [0, 4], arch: "warm", nexus: "BComp NUS, PhD at NUS", coauthors: ["Wei Jie Tan"], firms: ["antler", "iterative", "angel"], photo: true },
  // Team forming pair 2: UNSW robotics
  { name: "Liam Harrison", country: "Australia", aff: "unsw", title: "Postdoctoral Researcher", area: "robotics", fields: [0, 2], arch: "hot_connect", nexus: "PhD UNSW, ex-Boston Dynamics intern", coauthors: ["Sophie Nguyen", "Jack Thompson"], firms: ["blackbird", "squarepeg", "angel", "airtree", "antler", "ef"], x: true, photo: true },
  { name: "Sophie Nguyen", country: "Australia", aff: "unsw", title: "Senior Lecturer", area: "robotics", fields: [2, 0], arch: "warm", nexus: "PhD UNSW, Vietnamese-Australian", coauthors: ["Liam Harrison"], firms: ["airtree", "mainseq", "angel", "antler"], photo: true },
  // Team forming pair 3: Big tech LLM efficiency, SG nexus
  { name: "Kai Wen Lim", country: "United Kingdom", aff: "deepmind", title: "Senior Research Scientist", area: "llm", fields: [4, 0], arch: "warm", nexus: "PhD NUS, now at DeepMind London", coauthors: ["Jia Hui Zhang"], firms: ["peakxv", "angel", "iterative", "antler"], x: true, photo: true },
  { name: "Jia Hui Zhang", country: "United States", aff: "nvidia", title: "Research Scientist", area: "llm", fields: [4], arch: "warm", nexus: "PhD NTU, now at NVIDIA Santa Clara", coauthors: ["Kai Wen Lim"], firms: ["iterative", "wavemaker", "angel", "squarepeg"] },
  // Other hot / warm
  { name: "Priya Nair", country: "Singapore", aff: "astar", title: "Scientist", area: "bio", fields: [0, 3], arch: "hot_founder", nexus: "PhD Cambridge, A*STAR scholar", coauthors: ["Nadia Rahman"], firms: ["antler", "angel", "mainseq"], accel: "Antler Singapore residency", photo: true },
  { name: "Oliver Chen", country: "Australia", aff: "unimelb", title: "PhD Candidate", area: "cv", fields: [1], arch: "hot_connect", nexus: "BSc U Melbourne, PhD at U Melbourne", coauthors: ["Grace Patel"], firms: ["blackbird", "antler", "angel", "squarepeg", "iterative"], x: true },
  { name: "Minh Anh Tran", country: "Vietnam", aff: "vinai", title: "Research Scientist", area: "llm", fields: [2, 1], arch: "hot_connect", nexus: "PhD NUS, back in Hanoi at VinAI", coauthors: ["Arjun Menon"], firms: ["iterative", "antler", "angel", "insignia", "ef"], photo: true },
  { name: "Ethan Walsh", country: "Australia", aff: "anu", title: "Research Fellow", area: "materials", fields: [1, 0], arch: "warm", nexus: "PhD ANU", coauthors: ["Isabella Rossi"], firms: ["mainseq", "squarepeg", "angel", "ef"] },
  { name: "Arjun Menon", country: "Singapore", aff: "sea", title: "Research Engineer", area: "llm", fields: [1, 3], arch: "warm", nexus: "MSc NUS, now at Sea AI Lab", coauthors: ["Minh Anh Tran"], firms: ["wavemaker", "angel", "antler", "squarepeg"], x: true, photo: true },
  { name: "Grace Patel", country: "Australia", aff: "harrison", title: "Machine Learning Researcher", area: "cv", fields: [1, 0], arch: "warm_decay", nexus: "PhD U Sydney, now at Harrison.ai", coauthors: ["Oliver Chen"], firms: ["blackbird", "airtree"], photo: true },
  { name: "Rohan Das", country: "United States", aff: "stanford", title: "PhD Candidate", area: "bio", fields: [1, 2], arch: "warm", nexus: "IIT Bombay, PhD at Stanford, from Bengaluru", firms: ["peakxv", "angel", "iterative", "blackbird"], x: true },
  { name: "Nadia Rahman", country: "Singapore", aff: "ntu", title: "Assistant Professor", area: "bio", fields: [3, 2], arch: "warm_decay", nexus: "PhD NTU, Malaysian", coauthors: ["Priya Nair"], firms: ["insignia", "vertex"], photo: true },
  { name: "Tom Nakamura", country: "New Zealand", aff: "auckland", title: "Senior Lecturer", area: "robotics", fields: [3], arch: "warm", nexus: "PhD U Auckland, works with AU growers", firms: ["blackbird", "angel", "antler", "airtree"] },
  // Cool and quiet
  { name: "Siew Ling Goh", country: "Singapore", aff: "nus", title: "Associate Professor", area: "materials", fields: [0, 2], arch: "cool", nexus: "PhD MIT, NUS faculty since 2015", coauthors: ["Kenneth Ong"], photo: true },
  { name: "Kenneth Ong", country: "Singapore", aff: "nus", title: "Postdoctoral Researcher", area: "materials", fields: [2], arch: "cool", nexus: "PhD NUS", coauthors: ["Siew Ling Goh"], firms: ["vertex"] },
  { name: "Jun Hao Chua", country: "Singapore", aff: "ntu", title: "PhD Candidate", area: "cv", fields: [0, 2], arch: "cool", nexus: "BEng NTU, PhD at NTU", coauthors: ["Marcus Teo"], x: true },
  { name: "Mei Xuan Koh", country: "Singapore", aff: "bytedance", title: "Research Scientist", area: "cv", fields: [2], arch: "cool", nexus: "PhD NTU, now at ByteDance Singapore", photo: true },
  { name: "Rajesh Iyer", country: "Singapore", aff: "nus", title: "Assistant Professor", area: "llm", fields: [0, 1], arch: "cool", nexus: "PhD CMU, NUS faculty", coauthors: ["Wei Jie Tan"], x: true, photo: true },
  { name: "Clara Wong", country: "Singapore", aff: "aisg", title: "AI Engineer", area: "llm", fields: [2], arch: "quiet", nexus: "MSc NUS, AI Singapore SEA-LION team" },
  { name: "Daniel Seah", country: "Singapore", aff: "astar", title: "Senior Scientist", area: "robotics", fields: [0, 1], arch: "cool", nexus: "PhD ETH Zurich, A*STAR" , photo: true },
  { name: "Farah Aziz", country: "Malaysia", aff: "msra", title: "Researcher", area: "llm", fields: [3, 1], arch: "cool", nexus: "BSc NUS, Malaysian, MSR Asia", firms: ["angel"] },
  { name: "Yi Ling Ho", country: "Singapore", aff: "ntu", title: "Research Fellow", area: "bio", fields: [1], arch: "quiet", nexus: "PhD NTU", photo: true },
  { name: "Marcus Teo", country: "Singapore", aff: "ntu", title: "Associate Professor", area: "cv", fields: [0, 3], arch: "quiet", nexus: "PhD Oxford, NTU faculty", coauthors: ["Jun Hao Chua"] },
  { name: "Shreya Kapoor", country: "Singapore", aff: "amazon", title: "Applied Scientist", area: "llm", fields: [1, 4], arch: "cool", nexus: "PhD NUS, Amazon Singapore", firms: ["jungle"], photo: true },
  { name: "Bryan Lee", country: "Singapore", aff: "sea", title: "Research Scientist", area: "llm", fields: [4], arch: "quiet", nexus: "PhD NTU, Sea AI Lab" },
  { name: "Aisyah Noor", country: "Indonesia", aff: "nus", title: "PhD Candidate", area: "cv", fields: [3], arch: "cool", nexus: "From Jakarta, PhD at NUS", firms: ["angel"], photo: true },
  { name: "Isabella Rossi", country: "Australia", aff: "anu", title: "Professor", area: "materials", fields: [1, 3], arch: "quiet", nexus: "ANU faculty, ARC Laureate", coauthors: ["Ethan Walsh"] },
  { name: "Jack Thompson", country: "Australia", aff: "unsw", title: "PhD Candidate", area: "robotics", fields: [1], arch: "cool", nexus: "BEng UNSW, PhD at UNSW", coauthors: ["Liam Harrison"], photo: true },
  { name: "Mia Kowalski", country: "Australia", aff: "usyd", title: "Lecturer", area: "bio", fields: [0, 2], arch: "cool", nexus: "PhD U Sydney", firms: ["mainseq"], photo: true },
  { name: "Noah Fernando", country: "Australia", aff: "unimelb", title: "Research Fellow", area: "materials", fields: [0], arch: "quiet", nexus: "PhD U Melbourne, Sri Lankan-Australian" },
  { name: "Chloe Park", country: "Australia", aff: "usyd", title: "PhD Candidate", area: "llm", fields: [3, 0], arch: "cool", nexus: "BSc U Sydney, PhD at U Sydney", x: true, photo: true },
  { name: "Lucas Martin", country: "Australia", aff: "fair", title: "Research Scientist", area: "cv", fields: [0, 2], arch: "cool", nexus: "PhD ANU, Meta FAIR, based in Sydney", firms: ["temasek"] },
  { name: "Zara Hussain", country: "Australia", aff: "unsw", title: "Associate Professor", area: "bio", fields: [2, 3], arch: "quiet", nexus: "PhD UNSW, UNSW faculty", photo: true },
  { name: "Harry Brennan", country: "Australia", aff: "anu", title: "PhD Candidate", area: "materials", fields: [2], arch: "cool", nexus: "BSc ANU, PhD at ANU" },
  { name: "Emily Zhao", country: "Australia", aff: "unimelb", title: "Associate Professor", area: "cv", fields: [3, 2], arch: "quiet", nexus: "PhD U Melbourne, Melbourne faculty", photo: true },
  { name: "Ananya Rao", country: "India", aff: "iisc", title: "Assistant Professor", area: "llm", fields: [2, 0], arch: "cool", nexus: "PhD IISc, works on Indic and SEA languages", firms: ["peakxv"], x: true, photo: true },
  { name: "Rina Santoso", country: "Indonesia", aff: "ntu", title: "Postdoctoral Researcher", area: "materials", fields: [1], arch: "quiet", nexus: "From Surabaya, PhD at NTU" },
  { name: "Ploy Wongsakul", country: "Thailand", aff: "chula", title: "Lecturer", area: "robotics", fields: [3, 2], arch: "cool", nexus: "PhD Tokyo, Chulalongkorn faculty", photo: true },
];

let seed = 7;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const idOf = (name: string) => `r-${slug(name)}`;

function metrics(title: string) {
  const senior = /Professor/.test(title) ? 3 : /Senior|Scientist|Lecturer/.test(title) ? 2 : /Fellow|Postdoc|Researcher|Engineer/.test(title) ? 1 : 0;
  const h = [5, 11, 18, 30][senior] + Math.floor(rand() * [4, 6, 8, 14][senior]);
  const citations = Math.round(h * h * (2.2 + rand() * 2.5));
  const velocity = Math.round(citations * (0.18 + rand() * 0.3));
  return { h_index: h, citations, citation_velocity_12m: velocity, works_count: Math.round(h * (2 + rand() * 2.5)) };
}

function connections(s: Spec) {
  const firms = s.firms ?? [];
  // How recent each connection is, by archetype.
  const days: Record<Arch, () => number> = {
    hot_founder: () => 1 + Math.floor(rand() * 6),
    hot_connect: () => 1 + Math.floor(rand() * 8),
    warm: () => 2 + Math.floor(rand() * 10),
    warm_decay: () => 15 + Math.floor(rand() * 9),
    cool: () => 20 + Math.floor(rand() * 40),
    quiet: () => 60 + Math.floor(rand() * 60),
  };
  return firms.map((k) => {
    const f = FIRMS[k];
    return {
      investor_name: f.people[Math.floor(rand() * f.people.length)],
      firm: f.firm,
      firm_stage: f.stage,
      platform: rand() < 0.65 ? "linkedin" : "x",
      date: ago(days[s.arch]()),
    };
  });
}

const out = SPECS.map((s) => {
  const aff = AFF[s.aff];
  const fields = s.fields.filter((i): i is number => i !== undefined).map((i) => FIELDS[s.area][i]);
  const main = fields[0];
  const venues = VENUES[s.area];
  const m = metrics(s.title);
  const papers = PAPERS[main].map((title, i) => ({
    title,
    year: 2026 - i,
    venue: venues[i % venues.length],
    citations: Math.max(3, Math.round((m.citations / (6 + i * 4)) * (0.6 + rand() * 0.8))),
    url: `https://arxiv.org/abs/${24 + (2 - i)}${String(1 + Math.floor(rand() * 11)).padStart(2, "0")}.${String(10000 + Math.floor(rand() * 89999))}`,
  }));
  const conns = connections(s);
  const signals: { type: string; date: string; detail: string }[] = conns.map((c) => ({
    type: "investor_connection",
    date: c.date,
    detail: `Connected with ${c.investor_name}${c.firm_stage === "angel" ? " (angel)" : ` (${c.firm})`} on ${c.platform === "x" ? "X" : "LinkedIn"}`,
  }));
  const add = (type: string, d: number, detail: string) => signals.push({ type, date: ago(d), detail });
  switch (s.arch) {
    case "hot_founder":
      add("left_institution", 9, `Left ${aff.short} (${s.title})`);
      add("title_change", 5, `Headline changed to "Building something new"`);
      add("joined_accelerator", 3, `Joined ${s.accel}`);
      add("github_org", 4, `Created GitHub org "${slug(main).split("-")[0]}-labs"`);
      add("new_paper", 12, `Posted "${papers[0].title}" on arXiv`);
      break;
    case "hot_connect":
      add("new_paper", 6, `Posted "${papers[0].title}" on arXiv`);
      add("title_change", 2, `Headline changed to "Stealth. Ex-${aff.short}"`);
      break;
    case "warm":
      add("new_paper", 4 + Math.floor(rand() * 6), `"${papers[0].title}" accepted at ${papers[0].venue}`);
      break;
    case "warm_decay":
      add("left_institution", 19, `Left ${aff.short} (${s.title})`);
      add("new_paper", 22, `Posted "${papers[0].title}" on arXiv`);
      break;
    case "cool":
      add("new_paper", 10 + Math.floor(rand() * 15), `Posted "${papers[0].title}" on arXiv`);
      if (rand() < 0.4) add("grant", 35 + Math.floor(rand() * 30), pick(["Awarded an NRF Fellowship", "Won an ARC Discovery grant", "Received a Google Research Scholar award", "Awarded an AI Singapore research grant"]));
      break;
    case "quiet":
      add("new_paper", 45 + Math.floor(rand() * 60), `"${papers[0].title}" published in ${papers[0].venue}`);
      break;
  }
  return { s, id: idOf(s.name), aff, fields, papers, m, conns, signals };
});

// Co-authors who left their institution show up on each other's timelines.
const byName = new Map(out.map((r) => [r.s.name, r]));
for (const r of out) {
  for (const co of r.s.coauthors ?? []) {
    const other = byName.get(co);
    const left = other?.signals.find((x) => x.type === "left_institution");
    if (other && left) r.signals.push({ type: "coauthor_moved", date: left.date, detail: `Co-author ${co} left ${other.aff.short}` });
  }
}

const researchers = out.map(({ s, id, aff, fields, papers, m, conns, signals }, i) => ({
  id,
  name: s.name,
  avatar_url: s.photo ? `https://i.pravatar.cc/150?u=${id}` : null,
  title: s.title,
  affiliation: { name: aff.name, type: aff.type },
  country: s.country,
  nexus_reason: s.nexus,
  fields,
  research_summary: SUMMARY[fields[0]],
  metrics: m,
  top_papers: papers,
  coauthor_ids: (s.coauthors ?? []).map(idOf),
  linkedin_url: `https://www.linkedin.com/in/${slug(s.name)}`,
  x_url: s.x ? `https://x.com/${slug(s.name).replace(/-/g, "_")}` : null,
  investor_connections: conns,
  signals: signals.sort((a, b) => b.date.localeCompare(a.date)),
  last_checked_at: ago(0, 1 + (i % 9)),
  added_at: ago(3 + ((i * 7) % 80)),
}));

writeFileSync(new URL("../src/data/researchers.json", import.meta.url), JSON.stringify({ as_of: AS_OF.toISOString(), rebase_dates: true, researchers }, null, 2) + "\n");
console.log(`Wrote ${researchers.length} researchers`);

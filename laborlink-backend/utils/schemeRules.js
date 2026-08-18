const schemeRules = [
  {
    id: "bocw_enrollment",
    name: "BOCW Enrollment",
    check: (worker) => worker.bocwDays >= 90 && !worker.bocwEnrolled,
    sms: (worker) =>
      `${worker.name} ji, aap BOCW ke liye eligible hain! ₹2 lakh insurance + health card + scholarship. Ek kadam: CSC agent se miliye aur enroll karein. — LaborLink`,
    whatYouGet: "₹2 lakh accident insurance + Family health card + Bachhon ki scholarship + ₹2000 tool allowance",
    nextStep: "Najdeeki CSC centre jaiye. Saath mein: Aadhaar, passport photo, bank passbook, site certificate.",
    reason: "90 din kaam karo BOCW ke liye eligible hone ke liye",
  },
  {
    id: "jan_dhan",
    name: "Jan Dhan Yojana",
    check: (worker) => !worker.bankAccountVerified,
    sms: (worker) =>
      `${worker.name} ji, bank account nahi hai? Jan Dhan se free zero-balance account khulwaiye. Ek kadam: Nazdiki bank mein jaiye, Aadhaar le jaiye. — LaborLink`,
    whatYouGet: "Zero balance bank account + RuPay debit card + ₹2 lakh accident insurance + Overdraft facility",
    nextStep: "Nazdiki bank mein jaiye. Sirf Aadhaar card chahiye. Bilkul free hai.",
    reason: "Bank account verified hone par eligible honge",
  },
  {
    id: "ayushman",
    name: "Ayushman Bharat",
    check: (worker) => worker.healthFlag && !(worker.schemes && worker.schemes.ayushman),
    sms: (worker) =>
      `${worker.name} ji, Ayushman Bharat — ₹5 lakh tak free ilaaj puri family ke liye. Ek kadam: Nazdiki Ayushman centre mein jaiye. — LaborLink`,
    whatYouGet: "₹5 lakh tak free ilaaj + 1,500+ hospitals + Puri family covered",
    nextStep: "Nazdiki Ayushman Bharat centre ya CSC jaiye. Aadhaar card saath rakhiye.",
    reason: "Health flag set hone par eligible honge",
  },
  {
    id: "nsdc",
    name: "NSDC Skill Training",
    check: (worker) => worker.experienceLevel === 'beginner' && worker.bocwDays >= 30,
    sms: (worker) =>
      `${worker.name} ji, free skill training available hai! Naya skill seekho, zyada kamaao. Ek kadam: 56767 pe SMS karo SKILL — LaborLink`,
    whatYouGet: "Free skill training + Certificate + Job placement help + ₹500/day stipend during training",
    nextStep: "56767 pe SMS karein: SKILL aapka naam. Ya najdeeki NSDC centre jaiye.",
    reason: "30 din kaam karo aur beginner level par eligible honge",
  },
  {
    id: "vishwakarma",
    name: "PM Vishwakarma Yojana",
    check: (worker) => ['mason', 'carpenter', 'welder', 'plumber', 'electrician'].includes(
      (worker.primarySkill || '').toLowerCase()
    ),
    sms: (worker) =>
      `${worker.name} ji, PM Vishwakarma Yojana! ₹15,000 toolkit + free training + credit card. Ek kadam: CSC agent ko yeh SMS dikhao. — LaborLink`,
    whatYouGet: "₹15,000 toolkit grant + Free advanced training + PM Vishwakarma credit card + Certificate",
    nextStep: "CSC agent ko ye SMS dikhao ya pmvishwakarma.gov.in pe apply karein.",
    reason: "Mason, carpenter, welder, plumber ya electrician skill chahiye",
  },
  {
    id: "ujjwala_awas",
    name: "PM Ujjwala / PM Awas",
    check: (worker) => worker.gender === 'female' && !(worker.schemes && worker.schemes.ujjwala),
    sms: (worker) =>
      `${worker.name} ji, 2 sarkari yojanaen aapke liye: 1. Free gas connection (PM Ujjwala) 2. Pucca ghar (PM Awas) Ek kadam: Nazdiki CSC mein jaiye. — LaborLink`,
    whatYouGet: "Free LPG gas connection (PM Ujjwala) + Pucca ghar subsidy up to ₹2.5 lakh (PM Awas)",
    nextStep: "Nazdiki CSC centre jaiye. Aadhaar + ration card saath rakhiye.",
    reason: "Mahila workers ke liye eligible",
  },
];

module.exports = schemeRules;

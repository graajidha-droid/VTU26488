/**
 * Fallback Mock/Demo Notifications for Campus Notification Platform.
 * Spans across multiple times (minutes to days ago) to demonstrate recency decay.
 */

export const mockNotifications = [
  {
    id: "mock-001",
    type: "Placement",
    message: "Google Software Engineer Internship drive for 2027 grads is open. Apply by tomorrow!",
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 mins ago
    metadata: { company: "Google", deadline: "2026-06-18" }
  },
  {
    id: "mock-002",
    type: "Result",
    message: "Semester 5 End-Semester examination results have been published on the student portal.",
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(), // 2 hours ago
    metadata: { semester: "5th Sem" }
  },
  {
    id: "mock-003",
    type: "Event",
    message: "HackAfford 2026 Hackathon registrations are officially open. Top cash prize of ₹1,00,000!",
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 240).toISOString(), // 4 hours ago
    metadata: { venue: "Main Auditorium" }
  },
  {
    id: "mock-004",
    type: "Placement",
    message: "Microsoft SDE-1 placement drive scheduled for next Monday. Check your email for slot bookings.",
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(), // 8 hours ago
    metadata: { company: "Microsoft" }
  },
  {
    id: "mock-005",
    type: "Event",
    message: "Guest lecture on 'Generative AI and Agentic Systems' by Google DeepMind team at 2:00 PM.",
    is_read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(), // 18 hours ago
    metadata: { speaker: "DeepMind Team", hall: "Seminar Hall A" }
  },
  {
    id: "mock-006",
    type: "Result",
    message: "Internal Assessment marks for Advanced Algorithms and Graph Theory have been uploaded.",
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(), // 30 hours ago
    metadata: { course: "Advanced Algorithms" }
  },
  {
    id: "mock-007",
    type: "Placement",
    message: "Amazon Applied Scientist recruitment criteria updated. CSE & ECE branches are eligible.",
    is_read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(), // 3 days ago
    metadata: { company: "Amazon" }
  },
  {
    id: "mock-008",
    type: "Result",
    message: "Re-evaluation results for Semester 4 are now live. Verify grade cards before graduation.",
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 120).toISOString(), // 5 days ago
    metadata: {}
  },
  {
    id: "mock-009",
    type: "Event",
    message: "Annual Cultural Fest 'AffordSpree 2026' registration portal closes tonight at 11:59 PM.",
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 160).toISOString(), // 6.6 days ago
    metadata: {}
  },
  {
    id: "mock-010",
    type: "Placement",
    message: "Infosys InfyTQ hiring registration links are open. Complete the certifications to apply.",
    is_read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 240).toISOString(), // 10 days ago
    metadata: {}
  },
  {
    id: "mock-011",
    type: "Event",
    message: "Campus Cleanliness Drive on Saturday morning. Meet at the main lawns at 8:00 AM.",
    is_read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 300).toISOString(), // 12.5 days ago
    metadata: {}
  },
  {
    id: "mock-012",
    type: "Result",
    message: "Practical Lab examination schedule published. Slots cannot be swapped under any circumstance.",
    is_read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 400).toISOString(), // 16.6 days ago
    metadata: {}
  }
];

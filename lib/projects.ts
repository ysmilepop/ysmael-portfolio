// Projects, latest first. Used by both the card grid and the scroll scene.

export type Project = {
    title: string;
    role: string;
    isNew?: boolean;
    description: string;
    chips: string[];
    cover: { className: string; icon?: 'shield' | 'car'; image?: string; alt?: string };
    href?: string;
    linkText: string;
};

export const projects: Project[] = [
    {
        title: 'CodeScan',
        role: '2026 · Creator',
        isNew: true,
        description:
            'Upload a project and CodeScan checks it for security problems before it ships. It runs Semgrep, Trivy and Gitleaks inside locked-down Docker sandboxes to flag OWASP Top 10 issues, vulnerable dependencies and leaked secrets.',
        chips: ['Laravel', 'PHP', 'Docker', 'Queues', 'Semgrep'],
        cover: { className: 'cover-codescan', icon: 'shield' },
        linkText: 'Private repo · demo on request',
    },
    {
        title: 'Done Deal Toyota',
        role: '2026 · Full-Stack Developer',
        isNew: true,
        description:
            'Sales website and admin dashboard for a Toyota sales consultant: vehicle catalog with side-by-side comparison, financing calculator, quotation forms, an inquiry pipeline and a role-based CMS for vehicles, reviews and blog posts.',
        chips: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Supabase'],
        cover: { className: 'cover-toyota', icon: 'car' },
        linkText: 'In development · launching soon',
    },
    {
        title: 'LUH Expense Tracker',
        role: '2026 · Mobile Developer',
        isNew: true,
        description:
            'Offline-first mobile app for tracking money across wallets like Cash and GCash, with transfers, monthly category budgets, charts and reports, plus JSON/CSV backup. All data stays on the device.',
        chips: ['Flutter', 'Dart', 'SQLite', 'Material 3'],
        cover: { className: 'cover-luh', image: '/assets/luh-logo.png', alt: 'LUH app icon, a cartoon cat' },
        linkText: 'Android app · private repo',
    },
    {
        title: 'Eaglify Insurance Website',
        role: 'Intern Full-Stack Developer',
        description: 'Website where clients can buy insurance and apply to become financial advisors.',
        chips: ['HTML', 'CSS', 'JavaScript'],
        cover: { className: 'cover-eaglify', image: '/assets/Eaglify-Logo.png', alt: 'Eaglify logo' },
        href: 'https://eaglify.github.io/Eaglify/',
        linkText: 'Visit site ↗',
    },
    {
        title: 'Restroom Tracker',
        role: 'Lead Programmer',
        description: 'Mobile app that helps travelers find the nearest restroom.',
        chips: ['Mobile', 'Maps'],
        cover: { className: 'cover-restroom', image: '/assets/Restroom-Logo.jpg', alt: 'Restroom Tracker logo' },
        href: 'https://payrestroomtracker.github.io/PayrestroomTracker/',
        linkText: 'Visit site ↗',
    },
    {
        title: 'Daily Penny',
        role: 'Developer',
        description: 'Web app that tracks daily expenses to help users stick to a budget.',
        chips: ['HTML', 'CSS', 'JavaScript'],
        cover: { className: 'cover-penny', image: '/assets/dailyPenny-logo.png', alt: 'Daily Penny logo' },
        href: 'https://ysmilepop.github.io/Daily-Penny/',
        linkText: 'Visit site ↗',
    },
];

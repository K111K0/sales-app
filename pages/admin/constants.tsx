
import { SectionId, Product, KpiData, SalesMember, WorkflowStep, OrgNode, PolicyCard, PnblOrder } from './types';

// Manual Content Data
export const MANUAL_CONTENT = {
  intro: {
    title: "المقدمة: الدليل التشغيلي",
    subtitle: "الإصدار: 1.0 | تاريخ التحديث: 15/12/2025",
    content: "يهدف هذا الدليل إلى توحيد الإجراءات والسياسات وآليات العمل في ضيافة الرقمية وضمان وضوح المعلومات لجميع فرق العمل. نؤكد أن جميع المعلومات المعتمدة يجب أن تكون مكتوبة في هذا الدليل أو في القناة الرسمية للتحديثات.",
    prohibitions: [
      "نقل قرار تشغيل شفهيًا",
      "إعطاء أسعار شفوية دون توثيق",
      "اعتماد معلومات من أي قناة غير رسمية",
      "تنفيذ أي تحديث لم يُنشر رسميًا"
    ],
    note: "أي معلومة تُنقل شفويًا ولا يوجد لها أصل مكتوب تعتبر غير معتمدة."
  },
  salesTeam: {
    title: "هيكل ومسؤوليات فريق المبيعات",
    lead: "إسلام سيف (قائد الفريق)",
    members: [
      { name: "إسلام", role: "مدير المبيعات", kpi: "5 زيارات + 10 مكالمات", duties: "التخطيط، العملاء الكبار، متابعة التحصيل" },
      { name: "مؤمن", role: "مندوب مبيعات", kpi: "15 زيارة + 10 مكالمات", duties: "مبيعات مباشرة وإغلاق صفقات" },
      { name: "محمد شعبان", role: "مندوب مبيعات", kpi: "15 زيارة + 10 مكالمات", duties: "مبيعات مباشرة وإغلاق صفقات" },
      { name: "سارة", role: "مبيعات هاتفية", kpi: "3-5 زيارات + 50 مكالمة", duties: "مبيعات عن طريق الهاتف" }
    ],
    support: "كريم وعاطف (متابعة التوصيل والتصعيد)",
    meetings: [
      "الأحد صباحاً: التخطيط الأسبوعي والأهداف",
      "الأربعاء صباحاً: مراجعة الأداء والإنجازات",
      "نهاية كل يوم: اجتماع سريع"
    ]
  },
  servicesSales: {
    title: "مبيعات الخدمات",
    lead: "دنيا (قائد الفريق)",
    members: [
      { name: "أحمد نبيل", kpi: "50 مكالمة + 5 مقدمي خدمات", role: "مبيعات مباشرة، متابعة التنفيذ، استقطاب" },
      { name: "دنيا", kpi: "10 مكالمات + 5 مقدمي خدمات", role: "الدعم وإدارة العلاقات" }
    ]
  },
  creditPolicy: {
    limit: "15,000 ريال سعودي",
    terms: "30 يوم كحد أقصى",
    requirements: [
        "تقييم الملاءة المالية",
        "موافقة الرئيس التنفيذي",
        "توقيع اتفاقية رسمية"
    ]
  },
  updates: {
    title: "التحديثات والإصدارات",
    items: [
      "قد تتغير المنتجات والخدمات حسب توفر الموردين",
      "الحد الأدنى قابل للتعديل",
      "الأسعار قد تتغير وفقًا لأسعار المورد",
      "يتم إصدار أي تحديث عبر قناة التحديثات التشغيلية",
      "يعتبر الموظف ملتزمًا بالتحديث فور صدوره"
    ]
  }
};

export const PRODUCT_CATEGORIES = [
  {
    id: "hospitality_tools",
    name: "أدوات فندقية",
    vendor: "Anttej",
    image: "https://images.unsplash.com/photo-1552820728-8ac41f1ce891?q=80&w=800&auto=format&fit=crop",
    description: "أدوات عملية عالية الجودة لخدمة الضيوف",
    features: ["أكواب ورقية متعددة الطبقات", "أدوات تقديم فاخرة", "متانة عالية للاستخدام اليومي"]
  },
  {
    id: "water_beverages",
    name: "المياه والمشروبات",
    vendor: "Ava Waters",
    image: "https://images.unsplash.com/photo-1535228813916-e5e99eef4a34?q=80&w=800&auto=format&fit=crop",
    description: "مياه معبأة نقية بأحجام متنوعة للغرف والمطاعم",
    features: ["مياه نقية معالجة بالأوزون", "عبوات صديقة للبيئة", "خيارات أحجام متعددة (200مل - 1.5لتر)"]
  },
  {
    id: "bedding",
    name: "الفراش والمراتب",
    vendor: "Bed Boss",
    image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=800&auto=format&fit=crop",
    description: "مراتب فاخرة ومفروشات تضمن راحة النزيل",
    features: ["مراتب طبية مريحة", "أغطية قطنية 100%", "تصاميم فندقية راقية"]
  },
  {
    id: "care_hygiene",
    name: "العناية والنظافة",
    vendor: "Dhyafatech, HFCDA",
    image: "https://images.unsplash.com/photo-1599599810694-f3c4efba3fa0?q=80&w=800&auto=format&fit=crop",
    description: "منتجات تنظيف واستحمام احترافية",
    features: ["شامبو وصابون بجودة سبا", "منظفات ومعقمات معتمدة", "روائح منعشة تدوم طويلاً"]
  }
];


export const MOCK_WORKFLOW: WorkflowStep[] = [
  { id: 1, title: 'استلام الطلب', description: 'العميل يرسل الطلب (منشأة فندقية – شركة)', status: 'completed', assignee: 'العميل' },
  { id: 2, title: 'التحقق والمراجعة', description: 'فريق المبيعات يستقبل الطلب ويتحقق من البيانات (سجل، ضريبي، موقع)', status: 'completed', assignee: 'المبيعات' },
  { id: 3, title: 'إحالة للعمليات', description: 'فريق المبيعات يرسل الطلب للعمليات للتجهيز', status: 'current', assignee: 'المبيعات' },
  { id: 4, title: 'الاعتماد', description: 'العمليات تعتمد الطلب وتنسق مع الموردين/المستودع', status: 'pending', assignee: 'العمليات' },
  { id: 5, title: 'الشحن والتوصيل', description: 'متابعة حالة التوصيل وتحديث العميل', status: 'pending', assignee: 'اللوجستيات' },
  { id: 6, title: 'تأكيد الاستلام', description: 'تأكيد استلام العميل (إيصال استلام)', status: 'pending', assignee: 'المبيعات' },
  { id: 7, title: 'إغلاق الطلب', description: 'إغلاق الطلب في النظام وتوثيق الملاحظات', status: 'pending', assignee: 'النظام' },
];

export const MOCK_ORG_DATA: OrgNode = {
  name: "الرئيس التنفيذي",
  role: "الإدارة العليا",
  children: [
    {
      name: "إدارة المنتجات",
      role: "Product Mgmt",
      children: [
        { name: "تصعيد المشاكل", role: "Support" },
        { name: "خدمات السوق", role: "Market Services" },
        { name: "واجهة المستخدم", role: "UI/UX" }
      ]
    },
    {
      name: "إدارة الفئات",
      role: "Category Mgmt",
      children: [
        { name: "تسجيل الموردين", role: "Onboarding" },
        { name: "تخفيض الأسعار", role: "Pricing" },
        { name: "منتجات خارج الرياض", role: "Expansion" }
      ]
    },
    {
      name: "التنفيذ واللوجستيات",
      role: "Ops & Logistics",
      children: [
        { name: "إنشاء الطلب والدفع", role: "Processing" },
        { name: "تنسيق الموردين", role: "Vendor Coord" },
        { name: "التوصيل", role: "Last Mile" }
      ]
    },
    {
      name: "المبيعات",
      role: "Sales",
      children: [
        { name: "المبيعات المباشرة", role: "Direct Sales" },
        { name: "مبيعات الخدمات", role: "Services" },
        { name: "أداء المبيعات", role: "Performance" }
      ]
    }
  ]
};

export const MOCK_POLICIES: PolicyCard[] = [
  { id: '1', title: 'سياسة التسعير', summary: 'الأسعار ثابتة ولا تتغير إلا بعد اعتماد رسمي. يمنع تقديم أي خصم شفهي. الحد الأدنى للطلب ملزم.', category: 'compliance' },
  { id: '2', title: 'سياسة المبيعات', summary: 'تشمل المسؤوليات: إقناع العميل، استلام الطلب، التحقق من السجل التجاري والرقم الضريبي والموقع، وإدخال الطلب.', category: 'operational' },
  { id: '3', title: 'البيع بالآجل', summary: 'الحد الائتماني 15,000 ريال، فترة سداد 30 يوم. يتطلب تقييم مالي وموافقة الرئيس التنفيذي وتوقيع اتفاقية.', category: 'compliance' },
  { id: '4', title: 'إدارة الموردين', summary: 'التعامل حصراً مع موردين معتمدين. توثيق الاتفاقيات وتنظيم الأسعار. توفير بدائل سريعة.', category: 'operational' },
  { id: '5', title: 'الشحن والتوصيل', summary: 'التوصيل عبر موظفي الشركة أو شركات شحن. في حال التأخير، يجب إبلاغ العميل فوراً ورفع تقرير.', category: 'operational' },
  { id: '6', title: 'إيصال الاستلام', summary: 'يجب توقيع إيصال استلام من العميل (ورقي أو إلكتروني) كشرط أساسي لإغلاق الطلب، خاصة الآجل.', category: 'compliance' }
];

export const MOCK_PNBL_ORDERS: PnblOrder[] = [
  {
     id: 'ORD-2024-001',
     customerName: 'فندق النخيل بلازا',
     totalAmount: 15000,
     salesRep: 'أحمد محمد',
     status: 'ACTIVE',
     startDate: new Date('2024-01-01'),
     dueDate: new Date('2024-02-01'),
     documents: [
       { id: 'd1', type: 'CONTRACT', name: 'عقد التوريد السنوي', status: 'SIGNED', required: true, fileSize: '2.4 MB', signedDate: new Date('2024-01-01') },
       { id: 'd2', type: 'INVOICE', name: 'فاتورة ضريبية #9988', status: 'SIGNED', required: true, fileSize: '1.1 MB' },
       { id: 'd3', type: 'CHECKS', name: 'شيك ضمان', status: 'MISSING', required: true },
     ],
     payments: [
       { id: 'p1', amount: 5000, date: new Date('2024-01-15'), status: 'PAID', reference: 'TRX-123456' },
       { id: 'p2', amount: 5000, date: new Date('2024-02-01'), status: 'PENDING' },
       { id: 'p3', amount: 5000, date: new Date('2024-02-15'), status: 'PENDING' },
     ],
     riskScore: 25
  },
  {
     id: 'ORD-2024-005',
     customerName: 'مجموعة الفنادق الذهبية',
     totalAmount: 45000,
     salesRep: 'سارة علي',
     status: 'PENDING_DOCS',
     startDate: new Date('2024-01-10'),
     dueDate: new Date('2024-03-10'),
     documents: [
       { id: 'd4', type: 'CONTRACT', name: 'اتفاقية توريد', status: 'PENDING', required: true },
       { id: 'd5', type: 'ID_COPY', name: 'سجل تجاري', status: 'SIGNED', required: true, fileSize: '0.8 MB' },
     ],
     payments: [],
     riskScore: 60
  }
];




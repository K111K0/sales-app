import React, { useState, useEffect, useRef } from 'react';
import { ChevronRight, ChevronLeft, Eye, Target, Briefcase, Truck, TrendingUp, Layers, AlertTriangle } from 'lucide-react';

// --- Types and Interfaces ---

interface CarouselSlideData {
  title: string;
  badge?: { text: string; type: 'product' | 'fulfillment' | 'logistics' | 'sales' | 'category' };
  description: string;
  additionalText?: { content: string; style: 'primary-bold' | 'danger-bold' };
  listItems?: string[];
}

// --- Helper Components ---

// A generic card container with the Dexcenet style (white bg, rounded, subtle shadow, hover lift)
const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-slate-100 hover:shadow-md transition-all duration-300 hover:-translate-y-1 ${className}`}>
    {children}
  </div>
);

// Section Title with Dexcenet styling
const SectionTitle: React.FC<{ title: string; icon?: React.ReactNode }> = ({ title, icon }) => (
  <div className="flex items-center gap-3 mb-6 pb-4 border-b-2 border-blue-100">
    {icon && <div className="text-blue-500">{icon}</div>}
    <h2 className="text-2xl md:text-3xl font-bold text-slate-800">{title}</h2>
  </div>
);

// Styled badges for teams
const TeamBadge: React.FC<{ text: string; type: 'product' | 'fulfillment' | 'logistics' | 'sales' | 'category' }> = ({ text, type }) => {
  const colors = {
    product: 'bg-purple-100 text-purple-600 border-purple-200',
    fulfillment: 'bg-emerald-100 text-emerald-600 border-emerald-200',
    logistics: 'bg-emerald-100 text-emerald-600 border-emerald-200',
    sales: 'bg-emerald-100 text-emerald-600 border-emerald-200',
    category: 'bg-red-100 text-red-600 border-red-200',
  };
  return (
    <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-bold border ${colors[type]} mb-4`}>
      {text}
    </span>
  );
};

// --- Carousel Component (Replaced vanilla JS) ---
const IntroCarousel: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const autoSlideRef = useRef<NodeJS.Timeout | null>(null);

  const slides: CarouselSlideData[] = [
    {
      title: "المقدمة",
      description: "يهدف هذا الدليل إلى توحيد الإجراءات والسياسات وآليات العمل في ضيافة الرقمية وضمان وضوح المعلومات لجميع فرق العمل، ونؤكد أن جميع المعلومات المعتمدة يجب أن تكون مكتوبة في هذا الدليل أو في القناة الرسمية للتحديثات.",
      additionalText: { content: "منع المعلومات الشفهية:", style: 'primary-bold' },
      listItems: [
        "نقل قرار تشغيل شفهيًا",
        "إعطاء أسعار شفوية دون توثيق",
        "اعتماد معلومات من أي قناة غير رسمية",
        "تنفيذ أي تحديث لم يُنشر رسميًا"
      ],
    },
    {
      badge: { text: 'Product Management', type: 'product' },
      title: "إدارة المنتجات",
      description: "فريق إدارة المنتجات مسؤول عن تطوير وإدارة المنتجات والخدمات المقدمة في المنصة، وضمان جودتها وتوافقها مع احتياجات العملاء.",
      listItems: ["تصعيد مشاكل الخدمات", "التنفيذات الجديدة", "الخدمات المقدمة في السوق", "تعديلات واجهة المستخدم وتجربة المستخدم للسوق"],
    },
    {
      badge: { text: 'Fulfillment', type: 'fulfillment' },
      title: "قسم التنفيذ",
      description: "فريق التنفيذ مسؤول عن إتمام الطلبات من لحظة استلامها حتى تسليمها للعميل، والتنسيق مع جميع الأطراف المعنية.",
      listItems: ["إنشاء الطلب والدفع", "تأكيد المالية", "التنسيق مع الموردين", "تحديثات الطلب على النظام"],
    },
    {
      badge: { text: 'Logistics', type: 'logistics' },
      title: "قسم اللوجستيات",
      description: "فريق اللوجستيات يتولى إدارة عمليات الشحن والتوصيل والتنسيق مع المستودعات وشركات الشحن.",
      listItems: ["وضع الطلب على منصة المورد", "التوصيل بواسطة ضيافتك", "الاستلام الذاتي من العميل", "التنسيق مع المستودع", "تحديثات الطلب على النظام"],
    },
    {
      badge: { text: 'Sales Performance', type: 'sales' },
      title: "أداء المبيعات",
      description: "فريق أداء المبيعات مسؤول عن تحليل الأداء ووضع الأهداف ومتابعة النتائج لضمان تحقيق أهداف المبيعات.",
      listItems: ["التقارير والتحقق", "تحليل الزيارات", "تخصيص المناطق", "الأهداف ومؤشرات الأداء", "التقييمات اللاحقة"],
    },
    {
      badge: { text: 'Category Management', type: 'category' },
      title: "إدارة الفئات",
      description: "فريق إدارة الفئات يتولى إدارة الموردين والمنتجات والأسعار والعروض لضمان تنوع وتوفر المنتجات والخدمات.",
      listItems: ["تسجيل موردين جدد", "خفض الأسعار", "منتجات خارج الرياض", "إنشاء المنتجات على CS-Cart", "تحديثات الأسعار والعروض والخصومات"],
    },
  ];

  const nextSlide = () => setActiveIndex((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);

  useEffect(() => {
    autoSlideRef.current = setInterval(nextSlide, 5000);
    return () => { if (autoSlideRef.current) clearInterval(autoSlideRef.current); };
  }, []);

  return (
    <Card className="relative overflow-hidden p-0 md:p-0 bg-gradient-to-br from-blue-50/50 to-purple-50/50">
      <div className="relative min-h-[450px] flex items-center justify-center p-8 md:p-12">
        {/* Controls */}
        <button onClick={prevSlide} className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-white/50 text-blue-600 hover:bg-white/80 transition z-10">
          <ChevronRight size={24} />
        </button>
        <button onClick={nextSlide} className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-white/50 text-blue-600 hover:bg-white/80 transition z-10">
          <ChevronLeft size={24} />
        </button>

        {/* Slide Content */}
        <div className="text-center max-w-3xl mx-auto transition-opacity duration-500">
          {slides[activeIndex].badge && (
            <TeamBadge text={slides[activeIndex].badge!.text} type={slides[activeIndex].badge!.type} />
          )}
          <h3 className="text-3xl font-extrabold mb-4 text-slate-800">{slides[activeIndex].title}</h3>
          <p className="text-lg text-slate-600 leading-relaxed mb-6">{slides[activeIndex].description}</p>

          {slides[activeIndex].additionalText && (
            <div className={`mt-4 font-semibold ${slides[activeIndex].additionalText!.style === 'primary-bold' ? 'text-blue-600' : 'text-red-500'}`}>
              {slides[activeIndex].additionalText!.content}
            </div>
          )}
          
          {slides[activeIndex].listItems && (
            <ul className="inline-block text-right list-none p-0 my-4 space-y-2">
              {slides[activeIndex].listItems!.map((item, idx) => (
                <li key={idx} className="relative pr-6 text-slate-600 before:content-['•'] before:absolute before:right-0 before:text-blue-500 before:text-xl before:-mt-1">
                  {item}
                </li>
              ))}
            </ul>
          )}
           {activeIndex === 0 && (
             <div className="mt-4 text-red-500 font-bold">
               ألا يُعتد بأي معلومة تُنقل شفويًا، أي معلومة ليست مكتوبة = غير معتمدة.
             </div>
           )}
        </div>
      </div>

      {/* Indicators */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
        {slides.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setActiveIndex(idx)}
            className={`h-2 rounded-full transition-all duration-300 ${activeIndex === idx ? 'w-8 bg-gradient-to-r from-blue-500 to-purple-500' : 'w-2 bg-slate-300 hover:bg-slate-400'}`}
          />
        ))}
      </div>
    </Card>
  );
};

// --- Workflow Node Component for the complex diagram ---
// This uses standard CSS in the style prop to replicate the specific triangle shapes from the original HTML
const WorkflowNode: React.FC<{ type: 'yellow' | 'green' | 'brown' | 'pink' | 'blue'; children: React.ReactNode; isSpecial?: boolean }> = ({ type, children, isSpecial }) => {
  const colors = {
    yellow: { bg: '#fffbeb', border: '#fbbf24', text: '#92400e' },
    green: { bg: '#ecfdf5', border: '#10b981', text: '#065f46' },
    brown: { bg: '#fdfdea', border: '#d97706', text: '#92400e' }, // Adjusted brown to warmer yellow-brown
    pink: { bg: '#fdf2f8', border: '#ec4899', text: '#be185d' },
    blue: { bg: '#eff6ff', border: '#3b82f6', text: '#1e40af' },
  };

  const activeColor = colors[type];

  if (isSpecial) {
    return (
      <div className="bg-gradient-to-br from-blue-50/50 to-purple-50/50 border-2 border-blue-500 rounded-2xl p-6 my-8 mx-auto max-w-xl text-center font-extrabold text-lg text-blue-600 shadow-lg relative z-20">
        {children}
      </div>
    );
  }

  return (
    <div
      className="relative rounded-xl border-2 p-5 my-6 mx-auto max-w-lg transition-all hover:-translate-x-2 hover:shadow-md cursor-pointer z-20"
      style={{
        backgroundColor: activeColor.bg,
        borderColor: activeColor.border,
        color: activeColor.text
      }}
    >
       <div className="font-semibold text-[15px] leading-relaxed">
          {children}
       </div>
       {/* CSS Triangle replication */}
       <div
         className="hidden md:block absolute top-1/2 -translate-y-1/2 -right-[30px] w-0 h-0 z-30"
         style={{
           borderTop: '12px solid transparent',
           borderBottom: '12px solid transparent',
           borderRight: `20px solid ${activeColor.border}`,
         }}
       />
    </div>
  );
};

// --- Main Page Component ---

const Intro: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#f3f5f9] font-['Cairo',sans-serif] p-6 md:p-10 lg:p-16 text-slate-800" dir="rtl">
      <div className="max-w-6xl mx-auto">

        {/* --- Header --- */}
        <header className="text-center mb-12 bg-white p-8 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden">
           {/* Background aesthetic blob */}
           <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500"></div>

          <h1 className="text-4xl md:text-5xl font-extrabold mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            الدليل التشغيلي
          </h1>
          <div className="text-slate-500 mb-6 text-sm flex justify-center gap-4">
            <span><strong>الإصدار:</strong> 1.0</span>
            <span>|</span>
            <span><strong>تاريخ التحديث:</strong> 15/12/2025</span>
          </div>
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-4 font-semibold inline-block mx-auto flex items-center gap-2">
            <AlertTriangle size={20} />
            "لا يُعتمد أي تحديث إلا إذا كان مكتوبًا ومعلنًا رسميًا."
          </div>
        </header>

        {/* --- Introduction Section --- */}
        <section className="mb-16">
          <SectionTitle title="المقدمة" icon={<Eye />} />
          <IntroCarousel />
        </section>

        {/* --- Policies Section --- */}
        <section className="mb-16">
           <SectionTitle title="سياسات وإجراءات العمل" icon={<Target />} />
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Policy Cards */}
              <Card>
                  <h3 className="text-lg font-bold mb-4 text-blue-600 flex items-center gap-2">
                    <DollarSignIcon /> سياسات التسعير
                  </h3>
                  <p className="text-slate-600 mb-2"><strong>سياسة الأسعار:</strong></p>
                  <ul className="space-y-2 mb-4 text-slate-600">
                      <li className="flex items-start before:content-['→'] before:text-blue-500 before:ml-2">الأسعار ثابتة ولا تتغير إلا بعد اعتماد رسمي</li>
                      <li className="flex items-start before:content-['→'] before:text-blue-500 before:ml-2">لا يحق لأي موظف تقديم خصم دون موافقة مكتوبة</li>
                  </ul>
                  <p className="text-slate-600 text-sm"><strong>الحد الأدنى للطلب:</strong> يختلف حسب المنتج أو الخدمة ويتم توثيقه في قائمة المنتجات الرسمية.</p>
              </Card>

              <Card>
                  <h3 className="text-lg font-bold mb-4 text-blue-600 flex items-center gap-2">
                   <TrendingUpIcon /> سياسات المبيعات
                  </h3>
                  <p className="text-slate-600 mb-2"><strong>مسؤوليات فريق المبيعات:</strong></p>
                  <ul className="space-y-2 text-slate-600">
                      {['إقناع العملاء وتنفيذ المهام المطلوبة يومياً','استلام الطلب من العميل','التأكد من المعلومات والمستندات ومطابقتها','إدخال الطلب في المنصة','إرسال التفاصيل لفريق العمليات'].map((item, i) => (
                         <li key={i} className="flex items-start before:content-['→'] before:text-blue-500 before:ml-2">{item}</li>
                      ))}
                  </ul>
              </Card>

               <Card>
                   <h3 className="text-lg font-bold mb-4 text-blue-600 flex items-center gap-2">
                    <FileTextIcon /> المستندات المطلوبة
                   </h3>
                   <p className="text-slate-600 mb-2">يجب على فريق المبيعات التحقق من:</p>
                   <ul className="space-y-2 text-slate-600">
                       {['اسم العميل / المنشأة بشكل صحيح','السجل التجاري والرقم الضريبي','رقم جوال صحيح وفعّال','موقع التوصيل (لوكيشن + وصف دقيق)','طريقة الدفع المعتمدة'].map((item, i) => (
                           <li key={i} className="flex items-start before:content-['→'] before:text-blue-500 before:ml-2">{item}</li>
                       ))}
                   </ul>
               </Card>

               <Card>
                   <h3 className="text-lg font-bold mb-4 text-blue-600 flex items-center gap-2">
                    <SettingsIcon /> القسم التشغيلي
                   </h3>
                   <p className="text-slate-600 mb-2">إدارة وتنفيذ جميع العمليات التشغيلية في ضيافتك، وتشمل:</p>
                   <ul className="space-y-2 text-slate-600">
                       {['استقبال الطلبات الواردة من فريق المبيعات','التأكد من توفر المنتجات والخدمات المطلوبة','التنسيق المباشر مع الموردين','جدولة عمليات الشحن والتوصيل'].map((item, i) => (
                           <li key={i} className="flex items-start before:content-['→'] before:text-blue-500 before:ml-2">{item}</li>
                       ))}
                   </ul>
               </Card>

               <Card>
                   <h3 className="text-lg font-bold mb-4 text-blue-600 flex items-center gap-2">
                    <UsersIcon /> إدارة الموردين
                   </h3>
                   <p className="text-slate-600 mb-2"><strong>أهداف قسم إدارة الموردين:</strong></p>
                   <ul className="space-y-2 text-slate-600">
                       {['ضمان التعامل فقط مع موردين موثوقين ومعتمدين','تنظيم أسعار الموردين وتوثيق الاتفاقيات','توفير بدائل سريعة في حال تعذر المورد الحالي'].map((item, i) => (
                           <li key={i} className="flex items-start before:content-['→'] before:text-blue-500 before:ml-2">{item}</li>
                       ))}
                   </ul>
               </Card>

               <Card>
                   <h3 className="text-lg font-bold mb-4 text-blue-600 flex items-center gap-2">
                    <TruckIcon /> الشحن والتوصيل
                   </h3>
                   <p className="text-slate-600 mb-2"><strong>طرق التوصيل:</strong></p>
                   <ul className="space-y-2 mb-4 text-slate-600">
                       {['موظفين ضيافتك','شركات الشحن المتعاقدة','استلام العميل الذاتي'].map((item, i) => (
                           <li key={i} className="flex items-start before:content-['→'] before:text-blue-500 before:ml-2">{item}</li>
                       ))}
                   </ul>
                    <p className="text-slate-600 text-sm"><strong>التأخير:</strong> يتم تحديث العميل فورًا من قبل فريق المبيعات ورفع تقرير يومي بحالات التأخر.</p>
               </Card>
           </div>
        </section>

        {/* --- Simple Workflow Section --- */}
        <section className="mb-16">
             <SectionTitle title="سير العمل (Workflow)" icon={<Layers />} />
             <div className="flex flex-col gap-4">
                 {[
                     'العميل يرسل الطلب (منشأة فندقية – شركة)',
                     'فريق المبيعات يستقبل الطلب من العميل ويتحقق من المعلومات',
                     'فريق المبيعات يرسل الطلب للعمليات',
                     'العمليات تعتمد الطلب وترفع الطلب للتوصيل',
                     'متابعة حالة الطلب حتى وصوله',
                     'تأكيد استلام العميل',
                     'إغلاق الطلب في النظام'
                 ].map((step, index) => (
                     <Card key={index} className="flex items-center gap-4 p-4 md:p-6">
                         <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold shrink-0">
                             {index + 1}
                         </div>
                         <div className="text-slate-600 font-medium">{step}</div>
                     </Card>
                 ))}
             </div>
        </section>

        {/* --- Detailed Workflow Diagram Section --- */}
        <section className="mb-16">
             <SectionTitle title="سير العمل التفصيلي" icon={<GitMergeIcon />} />
             <Card className="overflow-x-auto bg-slate-50/50">
                  <div className="relative py-8 min-h-[2000px]">
                      {/* Main Flow */}
                      <WorkflowNode type="yellow"><strong>العميل</strong> - تظل قيد الانتظار</WorkflowNode>
                      <WorkflowNode type="brown">العميل لم يرسل الإيصال</WorkflowNode>
                      <WorkflowNode type="yellow">تم إنشاء طلب من المبيعات</WorkflowNode>
                      <WorkflowNode type="yellow">العميل أعد التحويل وأرسل الإيصال لموظف المبيعات</WorkflowNode>
                      <WorkflowNode type="brown">الحسابات لم تؤكد على التحويل</WorkflowNode>
                      <WorkflowNode type="yellow">موظف المبيعات يرسل الإيصال للحسابات للمتابعة</WorkflowNode>
                      <WorkflowNode type="green">تم التأكيد على التحويل من الحسابات</WorkflowNode>
                      <WorkflowNode type="yellow">تحويل لـ تم الدفع</WorkflowNode>
                      <WorkflowNode type="blue" isSpecial>المورد يرد بميعاد التوصيل المتوقع</WorkflowNode>
                      <WorkflowNode type="green">الباك أوفيس يرسل للمورد تفاصيل الطلب: المنتجات والكمية المطلوبة بدون أسعار - عنوان العميل - رقم الموبايل</WorkflowNode>
                      <WorkflowNode type="yellow">إرسال للمورد</WorkflowNode>
                      <WorkflowNode type="green">يتم التأكيد مع المورد قبل ميعاد التوصيل ب 24 ساعة إذا كان بالفعل سيتم التوصيل أم لا في الموعد المحدد</WorkflowNode>
                      <WorkflowNode type="yellow">متابعة من الباك أوفيس</WorkflowNode>
                      
                      {/* Branch Container */}
                      <div className="relative my-12 pr-10 md:pr-20">
                          {/* Branch Line */}
                          <div className="absolute right-10 top-0 bottom-0 w-1 bg-gradient-to-b from-pink-400/60 to-pink-300/30 border-r-2 border-dashed border-pink-400/60 z-10"></div>
                          
                          {/* Branch Header */}
                          <div className="mr-10 md:mr-20 bg-pink-100/50 border-2 border-pink-400 rounded-xl p-4 mb-8 text-center font-extrabold text-pink-600 relative z-20 shadow-sm">
                              مسار معالجة التأخير
                          </div>

                          {/* Branch Nodes */}
                          <div className="mr-10 md:mr-20">
                              <WorkflowNode type="pink">لن يتم التوصيل في الموعد المحدد</WorkflowNode>
                              <WorkflowNode type="pink">الإرسال لفريق Category Management للمتابعة مع المورد وانتظار الرد بنتيجة التواصل</WorkflowNode>
                              <WorkflowNode type="yellow">الرد خلال ساعتين من الإرسال</WorkflowNode>
                              <WorkflowNode type="yellow">كتابة نوت على الطلب</WorkflowNode>
                              <WorkflowNode type="yellow">نتيجة التواصل مع المورد</WorkflowNode>
                              <WorkflowNode type="pink">موظف المبيعات يتواصل مع العميل للتأكيد والمتابعة</WorkflowNode>
                              <WorkflowNode type="yellow">موظف المبيعات يكتب نوت</WorkflowNode>
                              <WorkflowNode type="yellow">تم التواصل مع العميل والرد كان كذا وكذا</WorkflowNode>
                          </div>
                      </div>

                      {/* Back to Main Flow */}
                      <WorkflowNode type="green">تأكيد المتابعة على الطلب وتحديث الحالة لـ "قيد التوصيل"</WorkflowNode>
                      <WorkflowNode type="yellow">كتابة نوت على الطلب</WorkflowNode>
                      <WorkflowNode type="yellow">تم التأكيد أن المورد سيصل في الموعد</WorkflowNode>
                      <WorkflowNode type="green">التأكيد مع المورد في يوم التوصيل عن طريق فريق الباك أوفيس إذا تم الطلب "تحديث الحالة لتم التوصيل"</WorkflowNode>
                      <WorkflowNode type="yellow">كتابة نوت على الطلب</WorkflowNode>
                      <WorkflowNode type="green">تم تحديث حالة الطلب بناءً على تحديث المورد</WorkflowNode>
                  </div>
             </Card>
        </section>

        {/* --- Org Chart Section --- */}
        <section className="mb-16">
            <SectionTitle title="الهيكل التنظيمي للفرق" icon={<Briefcase />} />
            <div className="flex flex-wrap justify-center gap-6">
                {/* Product Team */}
                <Card className="flex-1 min-w-[280px] border-2 border-purple-200 bg-purple-50/30 p-0 overflow-hidden hover:-translate-y-2">
                    <div className="bg-purple-500 text-white p-4 text-center font-extrabold text-lg">Product Management</div>
                    <div className="p-6">
                        {['تصعيد مشاكل الخدمات', 'التنفيذات الجديدة'].map((task, i) => <div key={i} className="bg-white/50 border border-slate-200 rounded p-3 mb-2 text-sm text-slate-600">{task}</div>)}
                        {['الخدمات المقدمة في السوق', 'تعديلات واجهة المستخدم وتجربة المستخدم للسوق'].map((task, i) => <div key={i} className="bg-amber-100/50 border border-amber-300/50 rounded p-3 mb-2 text-sm text-slate-600 font-medium">{task}</div>)}
                    </div>
                </Card>

                {/* Fulfillment Team */}
                <Card className="flex-1 min-w-[280px] border-2 border-emerald-200 bg-emerald-50/30 p-0 overflow-hidden hover:-translate-y-2">
                    <div className="bg-emerald-500 text-white p-4 text-center font-extrabold text-lg">Fulfillment</div>
                    <div className="p-6">
                         {['إنشاء الطلب والدفع', 'تأكيد المالية', 'التنسيق مع الموردين', 'تحديثات الطلب على النظام'].map((task, i) => <div key={i} className="bg-white/50 border border-slate-200 rounded p-3 mb-2 text-sm text-slate-600">{task}</div>)}
                    </div>
                </Card>

                {/* Logistics Team */}
                <Card className="flex-1 min-w-[280px] border-2 border-emerald-200 bg-emerald-50/30 p-0 overflow-hidden hover:-translate-y-2">
                    <div className="bg-emerald-500 text-white p-4 text-center font-extrabold text-lg">Logistics</div>
                    <div className="p-6">
                        {['إنشاء الطلب والدفع', 'تأكيد المالية'].map((task, i) => <div key={i} className="bg-white/50 border border-slate-200 rounded p-3 mb-2 text-sm text-slate-600">{task}</div>)}
                        {['وضع الطلب على منصة المورد', 'التوصيل بواسطة ضيافتك', 'الاستلام الذاتي من العميل'].map((task, i) => <div key={i} className="bg-amber-100/50 border border-amber-300/50 rounded p-3 mb-2 text-sm text-slate-600 font-medium">{task}</div>)}
                        {['التنسيق مع المستودع', 'تحديثات الطلب على النظام'].map((task, i) => <div key={i} className="bg-white/50 border border-slate-200 rounded p-3 mb-2 text-sm text-slate-600">{task}</div>)}
                    </div>
                </Card>

                 {/* Sales Team */}
                 <Card className="flex-1 min-w-[280px] border-2 border-emerald-200 bg-emerald-50/30 p-0 overflow-hidden hover:-translate-y-2">
                    <div className="bg-emerald-500 text-white p-4 text-center font-extrabold text-lg">Sales Performance</div>
                    <div className="p-6">
                         {['التقارير والتحقق', 'تحليل الزيارات', 'تخصيص المناطق', 'الأهداف ومؤشرات الأداء', 'التقييمات اللاحقة', 'مهام المبيعات الهاتفية'].map((task, i) => <div key={i} className="bg-white/50 border border-slate-200 rounded p-3 mb-2 text-sm text-slate-600">{task}</div>)}
                    </div>
                </Card>

                 {/* Category Team */}
                 <Card className="flex-1 min-w-[280px] border-2 border-red-200 bg-red-50/30 p-0 overflow-hidden hover:-translate-y-2">
                    <div className="bg-red-500 text-white p-4 text-center font-extrabold text-lg">Category Management</div>
                    <div className="p-6">
                         {['تسجيل موردين جدد', 'خفض الأسعار', 'منتجات خارج الرياض', 'إنشاء المنتجات على CS-Cart', 'تحديثات الأسعار والعروض والخصومات'].map((task, i) => <div key={i} className="bg-white/50 border border-slate-200 rounded p-3 mb-2 text-sm text-slate-600">{task}</div>)}
                    </div>
                </Card>
            </div>
        </section>

        {/* --- Updates Section --- */}
        <section className="mb-16">
            <SectionTitle title="التحديثات والإصدارات" icon={<RefreshIcon />} />
            <Card>
                <h3 className="text-lg font-bold mb-4 text-blue-600">سياسة التحديثات</h3>
                <ul className="space-y-2 mb-6 text-slate-600">
                    {['قد تتغير المنتجات والخدمات حسب توفر الموردين','الحد الأدنى قابل للتعديل','الأسعار قد تتغير وفقًا لأسعار المورد','يتم إصدار أي تحديث عبر قناة التحديثات التشغيلية','يعتبر الموظف ملتزمًا بالتحديث فور صدوره'].map((item, i) => (
                        <li key={i} className="flex items-start before:content-['→'] before:text-blue-500 before:ml-2">{item}</li>
                    ))}
                </ul>
                <div className="bg-red-50 border-r-4 border-red-500 p-4 text-red-700 font-semibold rounded">
                    يُعد الموظف مخالفًا إذا: لم يقرأ التحديث وتجاهل العمل به، خالف التحديث بعد صدوره، اعتمد على معلومات غير رسمية، أو سبب ضررًا للعمل بسبب عدم تطبيق التحديث.
                </div>
            </Card>
        </section>

      </div>
    </div>
  );
};

// --- Simple Icon Components (to avoid extra dependencies if lucide is not enough) ---
// Using Lucide icons where possible, filling in gaps with simple SVGs
const DollarSignIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>;
const TrendingUpIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>;
const FileTextIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>;
const SettingsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>;
const UsersIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>;
const TruckIcon = () => <Truck size={20} />;
const GitMergeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-git-merge"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/></svg>;
const RefreshIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 2v6h-6"></path><path d="M3 12a9 9 0 0 1 15-6.7L21 8"></path><path d="M3 22v-6h6"></path><path d="M21 12a9 9 0 0 1-15 6.7L3 16"></path></svg>;


export default Intro;
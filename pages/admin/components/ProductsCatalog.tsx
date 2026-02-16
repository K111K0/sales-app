import React, { useState } from 'react';
import { Download, FileText, Eye, X, Send, CheckCircle, ArrowLeft, Star, CheckCircle2, Zap } from 'lucide-react';
import catalogPdf from '../download.pdf';
import marketplacePreview from '../assets/marketplace.png';

interface FormData {
  name: string;
  email: string;
  phone: string;
  product: string;
  message: string;
}

interface SpecialOrderForm {
  productName: string;
  manufacturerName: string;
  hasSupplier: boolean | null;
  supplierName: string;
  supplierPhone: string;
}

// --- SERVICES OVERVIEW DATA ---
const SERVICES_OVERVIEW = {
  title: "الخدمات والحلول",
  description: "نقدم مجموعة شاملة من الخدمات الفندقية المتخصصة التي تغطي كل جوانب العملية التشغيلية، من الصيانة والتنظيف الى الأنظمة التقنية والخدمات الاستشارية، لضمان تشغيل فعال واحترافي لمنشأتك.",
  list: [
    "خدمات التشغيل والصيانة المتقدمة",
    "خدمات التنظيف والتعقيم",
    "حلول التصميم الداخلي والتأثيث",
    "أنظمة السلامة والأمان المتكاملة",
    "الأنظمة التقنية والتكنولوجيا",
    "الخدمات المالية والإدارية الموثوقة",
    "الحلول التسويقية والرقمية",
    "الاستشارات المتخصصة والتطوير"
  ]
};

// --- EXPERT ASSESSMENT CONTENT ---
const ASSESSMENT_CONTENT = {
  hero: {
    title: "تقييم احترافي شامل للمنشآت الفندقية",
    subtitle: "دعم استشاري وتحسين مستوى الامتياز",
    desc: "تقييم شامل من خبراء متخصصين يساعدك على رفع معايير الأداء والجودة لتحقيق معايير الامتياز. يتضمن التقييم تحليل شامل للعمليات وتحديد فرص التحسين وتقديم توصيات عملية مخصصة."
  },
  benefits: [
    { title: "ثقة تنظيمية وامتثال كامل", desc: "فهم عميق للمعايير الوطنية والدولية ومتطلبات السلامة والجودة." },
    { title: "توصيات مخصصة وقابلة للتنفيذ", desc: "حلول عملية تتناسب مع طبيعة منشأتك وإمكانياتك المالية." },
    { title: "تحسين الأداء والربحية", desc: "فرص محددة لتحسين كفاءة العمليات وزيادة رضا الضيوف والعائدات." },
    { title: "خطة عمل واضحة ومرحلية", desc: "تسلسل منطقي بالأولويات ومراحل التنفيذ المطلوبة." },
    { title: "دعم الخبراء المستمر", desc: "معايير احترافية عالية مدعومة بأفضل الممارسات العالمية." },
    { title: "سهولة التنفيذ والتوريد", desc: "وصول سريع إلى جميع المستلزمات اللازمة من خلال منصتنا المتكاملة." }
  ],
  steps: [
    { title: "التقييم الشامل", desc: "دراسة متعمقة لكل جوانب العملية التشغيلية والخدمات." },
    { title: "خطة تطوير مخصصة", desc: "قائمة مفصلة بالأولويات والمتطلبات والخطوات العملية." },
    { title: "التنفيذ والمتابعة", desc: "دعم مستمر أثناء تنفيذ التحسينات والتطويرات المخططة." }
  ]
};

const ProductsCatalog: React.FC = () => {
  const [showPdfViewer, setShowPdfViewer] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [showSpecialOrder, setShowSpecialOrder] = useState(false);
  const [specialOrderSubmitted, setSpecialOrderSubmitted] = useState(false);
  
  // Mock current user - in real app this comes from auth context
  const currentUser = {
    name: 'أحمد محمد',
    email: 'ahmed@example.com'
  };

  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    phone: '',
    product: '',
    message: ''
  });

  const [specialOrderForm, setSpecialOrderForm] = useState<SpecialOrderForm>({
    productName: '',
    manufacturerName: '',
    hasSupplier: null,
    supplierName: '',
    supplierPhone: ''
  });

  const pdfUrl = catalogPdf;
  const catalogTitle = 'كتالوج ضيافتك 2026';

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSpecialOrderChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setSpecialOrderForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSupplierChoice = (hasSupplier: boolean) => {
    setSpecialOrderForm(prev => ({
      ...prev,
      hasSupplier
    }));
  };

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    console.log('Form submitted:', formData);
    setFormSubmitted(true);
    
    setTimeout(() => {
      setFormData({
        name: '',
        email: '',
        phone: '',
        product: '',
        message: ''
      });
      setFormSubmitted(false);
    }, 3000);
  };

  const handleSpecialOrderSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    const finalData = {
      userName: currentUser.name,
      userEmail: currentUser.email,
      ...specialOrderForm
    };
    
    console.log('Special order submitted:', finalData);
    setSpecialOrderSubmitted(true);
    
    setTimeout(() => {
      setSpecialOrderForm({
        productName: '',
        manufacturerName: '',
        hasSupplier: null,
        supplierName: '',
        supplierPhone: ''
      });
      setSpecialOrderSubmitted(false);
      setShowSpecialOrder(false);
    }, 3000);
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="glass-panel p-8 rounded-3xl relative overflow-hidden mb-8">
        <div className="absolute top-0 right-0 w-full h-full bg-linear-to-l from-primary/5 to-transparent z-0" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <FileText className="text-primary" size={32} />
            <h2 className="text-3xl font-bold text-gray-900">ما نقدمه من منتجات و خدمات</h2>
          </div>
          <p className="text-gray-600 text-lg mt-4">اطّلع على قائمة المنتجات والخدمات الشاملة لعام 2026</p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* PDF Viewer Card */}
        <div className="lg:col-span-2">
          <div className="glass-panel p-8 rounded-3xl border border-white/60">
            <div className="mb-6">
              <h3 className="text-2xl font-bold text-gray-900 mb-2">{catalogTitle}</h3>
            </div>

            {/* PDF Embed Preview with Enhanced Design */}
            <div className="rounded-2xl overflow-hidden mb-6 border-2 border-gray-200 h-150 flex flex-col bg-linear-to-br from-gray-50 to-gray-100">
              {showPdfViewer ? (
                <div className="flex-1 flex flex-col">
                  <div className="bg-gray-800 text-strong p-3 flex items-center justify-between">
                    <span className="text-sm font-medium">{catalogTitle}</span>
                    <button
                      onClick={() => setShowPdfViewer(false)}
                      className="p-1 hover:bg-gray-700 rounded transition-colors"
                    >
                      <X size={20} />
                    </button>
                  </div>
                  <iframe
                    src={pdfUrl + '#toolbar=1&navpanes=0&scrollbar=1'}
                    className="flex-1 w-full border-0"
                    title="PDF Catalog Viewer"
                  />
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-between p-8 text-center cursor-pointer group relative overflow-hidden"
                  onClick={() => setShowPdfViewer(true)}
                >

                <img src={marketplacePreview} alt="Catalog Preview" className="m-30 object-cover" />

                </div>
                
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = pdfUrl;
                  link.download = catalogTitle + '.pdf';
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                }}
                className="flex-1 py-3 bg-primary rounded-lg font-semibold hover:bg-blue-700 hover:text-on-accent transition-colors flex items-center justify-center gap-2 shadow-lg shadow-black-500/20"
              >
                <Download size={20} />
                <span>Download PDF</span>
              </button>
              <button
                onClick={() => setShowPdfViewer(true)}
                className="flex-1 py-3 bg-purple-600 rounded-lg font-semibold hover:bg-purple-800 text-on-accent transition-colors flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20"
              >
                <Eye size={20} />
                <span>معاينة الكتالوج</span>
              </button>
            </div>
          </div>
        </div>

        {/* Info Card */}
        <div className="h-200 flex flex-col">
          <div className="glass-panel p-8 rounded-2xl border border-white/60 bg-linear-to-br from-blue-50/50 to-purple-50/50 hover:shadow-xl transition-all h-full flex flex-col">
            <div className="flex items-start justify-between mb-6">
              <div className="flex-1">
            <h4 className="font-bold text-2xl text-gray-900 mb-3">توفير المنتجات</h4>
            <p className="text-gray-700 leading-relaxed mb-4">لم تجد المنتج اللي تحتاجه في الكتالوج؟ يمكننا مساعدتك.</p>
            <p className="text-gray-700 leading-relaxed mb-4">نقدر نساعدك تحصل على أي منتج تحتاجه بأفضل الأسعار.</p>
              </div>
              <div className="shrink-0 p-4 bg-white rounded-full shadow-lg">
            <Zap className="text-blue-600" size={32} />
              </div>
            </div>

            <div className="space-y-3 flex-1">
              <div className="flex items-start gap-3 p-3  rounded-lg hover:bg-white transition-colors">
            <div className="p-2 bg-blue-100 rounded-lg mt-0 shrink-0">
              <CheckCircle2 size={18} className="text-blue-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">أخبرنا بالمنتج</p>
              <p className="text-sm text-gray-600">اسم المنتج والشركة المصنعة اللي تحتاجه</p>
            </div>
              </div>

              <div className="flex items-start gap-3 p-3  rounded-lg hover:bg-white transition-colors">
            <div className="p-2 bg-green-100 rounded-lg mt-0 shrink-0">
              <CheckCircle2 size={18} className="text-green-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">نبحث عن الأفضل</p>
              <p className="text-sm text-gray-600">نوجد لك أفضل سعر وجودة من موردينا</p>
            </div>
              </div>

              <div className="flex items-start gap-3 p-3  rounded-lg hover:bg-white transition-colors">
            <div className="p-2 bg-purple-100 rounded-lg mt-0 shrink-0">
              <CheckCircle2 size={18} className="text-purple-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">تنفيذ الطلب</p>
              <p className="text-sm text-gray-600">المتابعه الى ان يتم اتاحة المنتج</p>
            </div>
              </div>
            </div>

            <button
              onClick={() => setShowSpecialOrder(true)}
              className="w-full mt-auto py-3 bg-linear-to-r from-blue-600 to-purple-600 text-on-accent rounded-xl font-bold hover:shadow-lg hover:shadow-purple-500/40 transition-all duration-300 flex items-center justify-center gap-2 hover:scale-105 active:scale-95"
            >
              <Send size={18} />
              <span>ابحث عن منتج</span>
            </button>
          </div>
        </div>
      </div>

      {/* Special Order Modal */}
      {showSpecialOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
            {/* Header */}
            <div className="bg-linear-to-r from-blue-600 to-purple-600 text-on-accent p-6 flex items-center justify-between">
              <h3 className="text-2xl font-bold">طلب منتج محدد</h3>
              <button
                onClick={() => setShowSpecialOrder(false)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {/* Form Content */}
            <div className="p-8">
              {specialOrderSubmitted ? (
                <div className="text-center py-8">
                  <div className="flex items-center justify-center gap-2 text-green-700 font-semibold mb-4">
                    <CheckCircle size={32} />
                    <span>تم استقبال طلبك بنجاح!</span>
                  </div>
                  <p className="text-gray-600 mb-2">سيتم معالجة طلبك في أقرب وقت</p>
                  <p className="text-sm text-gray-500">سيتصل بك الفريق على البريد الإلكتروني: {currentUser.email}</p>
                </div>
              ) : (
                <form onSubmit={handleSpecialOrderSubmit} className="space-y-6">
                  {/* Auto-filled User Info */}
                  <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                    <p className="text-sm text-blue-700">
                      <span className="font-semibold">اسم المستخدم:</span> {currentUser.name}
                    </p>
                  </div>

                  {/* Product Name */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      اسم المنتج المطلوب <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="productName"
                      placeholder=""
                      value={specialOrderForm.productName}
                      onChange={handleSpecialOrderChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* Manufacturer Name */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      الشركة المصنعة <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="manufacturerName"
                      placeholder=""
                      value={specialOrderForm.manufacturerName}
                      onChange={handleSpecialOrderChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* Supplier Choice */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-3">
                      هل تعرف مورد يوفر هذا المنتج؟ <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => handleSupplierChoice(true)}
                        className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all duration-300 border-2 ${
                          specialOrderForm.hasSupplier === true
                            ? 'bg-green-500 text-strong border-green-600 shadow-lg'
                            : 'bg-white text-gray-700 border-gray-300 hover:border-green-400'
                        }`}
                      >
                        نعم
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSupplierChoice(false)}
                        className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all duration-300 border-2 ${
                          specialOrderForm.hasSupplier === false
                            ? 'bg-orange-500 text-on-accent border-orange-600 shadow-lg'
                            : 'bg-white text-gray-700 border-gray-300 hover:border-orange-400'
                        }`}
                      >
                        لا
                      </button>
                    </div>
                  </div>

                  {/* Supplier Details - Show only if user selected "Yes" */}
                  {specialOrderForm.hasSupplier === true && (
                    <div className="space-y-4 p-4 bg-gray-50 rounded-xl border-2 border-green-200">
                      <div>
                        <label className="block text-sm font-semibold text-gray-900 mb-2">
                          اسم المورد <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          name="supplierName"
                          placeholder=""
                          value={specialOrderForm.supplierName}
                          onChange={handleSpecialOrderChange}
                          required={specialOrderForm.hasSupplier === true}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-900 mb-2">
                          رقم تواصل المورد <span className="text-gray-500">(اختياري)</span>
                        </label>
                        <input
                          type="tel"
                          name="supplierPhone"
                          placeholder="رقم الهاتف أو البريد الإلكتروني"
                          value={specialOrderForm.supplierPhone}
                          onChange={handleSpecialOrderChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                    </div>
                  )}

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={specialOrderForm.hasSupplier === null}
                    className="w-full py-3 bg-linear-to-r from-blue-600 to-purple-600 text-on-accent rounded-lg font-bold hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105"
                  >
                    <Send size={18} />
                    <span>إرسال الطلب</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Services Overview Section */}
      <div className="space-y-6">
        <div className="glass-panel p-8 rounded-3xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-linear-to-l from-purple-500/10 to-transparent z-0" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <Star className="text-purple-600" size={32} />
              <h2 className="text-3xl font-bold text-gray-900">{SERVICES_OVERVIEW.title}</h2>
            </div>
            <p className="text-gray-700 text-lg leading-relaxed mb-8">{SERVICES_OVERVIEW.description}</p>

            {/* Services Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {SERVICES_OVERVIEW.list.map((service, idx) => (
                <div key={idx} className="card-glass p-6 rounded-2xl border border-white/60 hover:shadow-lg hover:border-white transition-all duration-300 group">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-purple-100 rounded-lg mt-1 group-hover:bg-purple-200 transition-colors">
                      <CheckCircle2 size={20} className="text-purple-600" />
                    </div>
                    <p className="font-semibold text-gray-900 group-hover:text-purple-600 transition-colors">{service}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Expert Assessment Section */}
      <div className="space-y-8">
        {/* Hero Section */}
        <div className="glass-panel p-8 rounded-3xl bg-linear-to-br from-blue-50 to-purple-50 border border-white/60">
            <div className="flex items-center gap-3 mb-4">
              <Star className="text-purple-600" size={32} />
              <h2 className="text-3xl font-bold text-gray-900">{ASSESSMENT_CONTENT.hero.title}</h2>
            </div>            
            <p className="text-gray-700 leading-relaxed">{ASSESSMENT_CONTENT.hero.desc}</p>

        <p className="text-strong leading-relaxed"> 


               .
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ASSESSMENT_CONTENT.benefits.map((benefit, idx) => (
              <div key={idx} className="glass-panel p-6 rounded-2xl border border-white/60 hover:shadow-xl transition-all group">
                <div className="flex items-start gap-3 mb-3">
                  <div className="p-2 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors shrink-0">
                    <Zap size={20} className="text-blue-600" />
                  </div>
                  <h4 className="font-bold text-lg text-gray-900">{benefit.title}</h4>
                </div>
                <p className="text-gray-700 text-sm leading-relaxed">{benefit.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Steps Timeline */}
       

      </div>
    </div>
  );
};

export default ProductsCatalog;

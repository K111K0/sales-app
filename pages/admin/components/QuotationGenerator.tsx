import React, { useEffect, useMemo, useState } from 'react';
import html2pdf from 'html2pdf.js';
import { supabase } from '../../../lib/supabase';
import { Download, ArrowLeft, ArrowRight, CheckCircle } from 'lucide-react';

interface VendorRow {
  company_id: string | null;
  company_name: string | null;
  state_names?: string | null;
}

interface ProductRow {
  id: number | string;
  product_id: string | null;
  product_name: string | null;
  product_code: string | null;
  company_id: string | null;
  price: number | string | null;
  list_price: number | string | null;
  raw_record?: Record<string, any> | null;
}

interface Product {
  id: string;
  name: string;
  code: string;
  companyId: string;
  companyName: string;
  price: number;
  listPrice?: number;
  imageUrl?: string;
}

interface QuantityMap {
  [productId: string]: number;
}

const toNumber = (value: unknown, fallback = 0): number => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const parsed = Number(String(value ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : fallback;
};

const extractImageUrl = (raw: Record<string, any> | null | undefined): string | undefined => {
  if (!raw) return undefined;

  const detailed = raw.detailed || raw?.image_pairs?.[Object.keys(raw?.image_pairs || {})[0]]?.detailed;
  const candidates = [
    raw?.image_pairs?.[Object.keys(raw?.image_pairs || {})[0]]?.detailed?.https_image_path,
    raw?.image_pairs?.[Object.keys(raw?.image_pairs || {})[0]]?.detailed?.image_path,
    detailed?.https_image_path,
    detailed?.image_path,
    raw?.http_image_path,
    raw?.https_image_path
  ].filter(Boolean);

  return candidates.length ? String(candidates[0]) : undefined;
};

const QuotationGenerator: React.FC = () => {
  const [lang, setLang] = useState<'ar' | 'en'>(() => {
    const saved = localStorage.getItem('quotationLang');
    return (saved as 'ar' | 'en') || 'ar';
  });

  const t = (en: string, ar: string) => (lang === 'ar' ? ar : en);

  const handleLangSwitch = (newLang: 'ar' | 'en') => {
    if (newLang !== lang) {
      localStorage.setItem('quotationLang', newLang);
      setLang(newLang);
    }
  };

  const [vendors, setVendors] = useState<VendorRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadingPDF, setLoadingPDF] = useState(false);
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
  const [searchCompany, setSearchCompany] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [quantities, setQuantities] = useState<QuantityMap>({});
  const [searchProduct, setSearchProduct] = useState('');
  const [step, setStep] = useState(1);
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [salesName, setSalesName] = useState('');
  const [salesPhone, setSalesPhone] = useState('');
  const [includeGrandTotal, setIncludeGrandTotal] = useState(true);
  const [enableExtraDiscount, setEnableExtraDiscount] = useState(false);
  const [extraDiscountPercent, setExtraDiscountPercent] = useState(0);

  useEffect(() => {
    const loadData = async () => {
      setLoadingData(true);
      try {
        const { data: vendorData, error: vendorError } = await supabase
          .from('cscart_vendors_full')
          .select('company_id, company_name, state_names')
          .limit(3000);

        if (vendorError) {
          console.error('Error fetching vendors:', vendorError);
        }

        const { data: productData, error: productError } = await supabase
          .from('cscart_products')
          .select('id, product_id, product_name, product_code, company_id, price, list_price, raw_record')
          .limit(5000);

        if (productError) {
          console.error('Error fetching products:', productError);
        }

        const vendorMap = new Map<string, string>();
        (vendorData || []).forEach((vendor: VendorRow) => {
          const companyId = String(vendor.company_id || '').trim();
          const companyName = String(vendor.company_name || '').trim();
          if (companyId && companyName) {
            vendorMap.set(companyId, companyName);
          }
        });

        const mappedProducts: Product[] = ((productData || []) as any[]).map((item: any) => {
          const raw = (typeof item.raw_record === 'object' ? item.raw_record : {}) as Record<string, any> || {};
          const companyId = String(item.company_id || (raw as any)?.company_id || '').trim();
          const companyName = vendorMap.get(companyId) || companyId || t('Unknown Vendor', 'بائع غير معروف');
          const name = String((raw as any)?.product || item.product_name || '').trim();
          const imageUrl = extractImageUrl(raw);

          return {
            id: String(item.product_id || item.id),
            name: name || t('Unnamed Product', 'منتج بدون اسم'),
            code: String(item.product_code || (raw as any)?.product_code || ''),
            companyId,
            companyName,
            price: toNumber((raw as any)?.price ?? item.price),
            listPrice: toNumber((raw as any)?.list_price ?? item.list_price),
            imageUrl
          };
        });

        setVendors(vendorData || []);
        setProducts(mappedProducts);
      } finally {
        setLoadingData(false);
      }
    };

    void loadData();
  }, [lang]);

  const filteredCompanies = useMemo(() => {
    const query = searchCompany.trim().toLowerCase();
    return vendors.filter((vendor: VendorRow) => {
      const name = String(vendor.company_name || '').toLowerCase();
      const state = String(vendor.state_names || '').toLowerCase();
      return name.includes(query) || state.includes(query) || String(vendor.company_id || '').includes(query);
    });
  }, [searchCompany, vendors]);

  const filteredProducts = useMemo(() => {
    const query = searchProduct.trim().toLowerCase();
    return products.filter((product: Product) => {
      if (selectedCompanies.length > 0 && !selectedCompanies.includes(product.companyId)) {
        return false;
      }
      if (!query) return true;
      return (
        product.name.toLowerCase().includes(query) ||
        product.code.toLowerCase().includes(query) ||
        product.companyName.toLowerCase().includes(query)
      );
    });
  }, [products, searchProduct, selectedCompanies]);

  const selectedProductDetails = useMemo(
    () => products.filter((product: Product) => selectedProducts.includes(product.id)),
    [products, selectedProducts]
  );

  const subtotal = selectedProductDetails.reduce(
    (sum: number, product: Product) => sum + product.price * (quantities[product.id] || 0),
    0
  );

  const discountedTotal = enableExtraDiscount
    ? subtotal * (1 - Math.min(extraDiscountPercent, 100) / 100)
    : subtotal;

  const handleCompanyToggle = (companyId: string) => {
    setSelectedCompanies((prev: string[]) => {
      if (prev.includes(companyId)) {
        return prev.filter((id: string) => id !== companyId);
      }
      return [...prev, companyId];
    });
  };

  const handleSelectAllVendors = () => {
    const allIds = filteredCompanies
      .map((vendor: VendorRow) => String(vendor.company_id || '').trim())
      .filter(Boolean);

    const allSelected = allIds.every((id: string) => selectedCompanies.includes(id));
    setSelectedCompanies(allSelected ? [] : allIds);
  };

  const handleProductAdd = (product: Product) => {
    if (!selectedProducts.includes(product.id)) {
      setSelectedProducts((prev: string[]) => [...prev, product.id]);
      setQuantities((prev: QuantityMap) => ({ ...prev, [product.id]: prev[product.id] || 1 }));
    }
  };

  const handleSelectAllProducts = () => {
    const ids = filteredProducts.map((product: Product) => product.id);
    const allSelected = ids.length > 0 && ids.every((id: string) => selectedProducts.includes(id));

    if (allSelected) {
      setSelectedProducts((prev: string[]) => prev.filter((id: string) => !ids.includes(id)));
    } else {
      setSelectedProducts((prev: string[]) => Array.from(new Set([...prev, ...ids])));
      setQuantities((prev: QuantityMap) => {
        const next = { ...prev };
        ids.forEach((id: string) => {
          if (!next[id]) next[id] = 1;
        });
        return next;
      });
    }
  };

  const handleProductRemove = (productId: string) => {
    setSelectedProducts((prev: string[]) => prev.filter((id: string) => id !== productId));
    setQuantities((prev: QuantityMap) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  };

  const handleQuantityChange = (productId: string, value: string) => {
    const numValue = Math.max(1, parseInt(value, 10) || 1);
    setQuantities((prev: QuantityMap) => ({ ...prev, [productId]: numValue }));
  };

  const handleNext = () => {
    if (step === 1 && selectedCompanies.length === 0) {
      setAlertMessage(t('Please select at least one vendor', 'يرجى تحديد بائع واحد على الأقل'));
      setShowAlert(true);
      return;
    }
    if (step === 2 && selectedProducts.length === 0) {
      setAlertMessage(t('Please select at least one product', 'يرجى تحديد منتج واحد على الأقل'));
      setShowAlert(true);
      return;
    }
    setShowAlert(false);
    setStep(step + 1);
  };

  const handleBack = () => setStep(step - 1);

  const handleDownloadPDF = async () => {
    if (!selectedCompanies.length || !selectedProducts.length || !buyerName.trim() || !buyerPhone.trim() || !salesName.trim() || !salesPhone.trim()) {
      setAlertMessage(t('Please fill in all required fields', 'يرجى ملء جميع الحقول المطلوبة'));
      setShowAlert(true);
      return;
    }

    setShowAlert(false);
    setLoadingPDF(true);

    try {
      const preview = document.getElementById('quotation-preview');
      if (!preview) {
        throw new Error('Quotation preview element not found');
      }

      const dateStr = new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-EG').replace(/\//g, '-');
      const safeName = buyerName.replace(/[^\w\s-]/g, '').replace(/\s+/g, '_');
      const filename = `${safeName || 'quotation'}_${dateStr}.pdf`;

      const opt = {
        margin: [10, 10, 10, 10] as [number, number, number, number],
        filename,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const },
        pagebreak: { mode: 'avoid-all' }
      };

      await html2pdf().set(opt).from(preview).save();
    } catch (error) {
      console.error('Error generating PDF:', error);
      setAlertMessage(t('Failed to generate PDF', 'فشل في إنشاء ملف PDF'));
      setShowAlert(true);
    } finally {
      setLoadingPDF(false);
    }
  };

  return (
    <div className="w-full h-full bg-gradient-to-br from-slate-50 to-slate-100 p-8 rounded-3xl shadow-lg">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900">{t('Quotation Generator', 'منشئ عروض الأسعار')}</h1>
            <p className="text-sm text-slate-500 mt-1">{t('Pulling live vendor + product data from Supabase', 'جذب بيانات البائعين والمنتجات المباشرة من Supabase')}</p>
          </div>
          <button
            onClick={() => handleLangSwitch(lang === 'ar' ? 'en' : 'ar')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            {lang === 'ar' ? 'English' : 'العربية'}
          </button>
        </div>

        {loadingData && (
          <div className="bg-white rounded-xl p-6 shadow-md">
            <p className="text-slate-600">{t('Loading vendors and products...', 'جاري تحميل البائعين والمنتجات...')}</p>
          </div>
        )}

        {!loadingData && step === 1 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold text-slate-800">{t('Select Vendors', 'حدد البائعين')}</h2>
              <button
                onClick={handleSelectAllVendors}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                {t('Select all', 'تحديد الكل')}
              </button>
            </div>

            <input
              type="text"
              placeholder={t('Search vendors', 'بحث عن بائعين')}
              value={searchCompany}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchCompany(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCompanies.map((vendor: VendorRow) => {
                const companyId = String(vendor.company_id || '').trim();
                if (!companyId) return null;
                const isSelected = selectedCompanies.includes(companyId);
                return (
                  <button
                    key={companyId}
                    type="button"
                    onClick={() => handleCompanyToggle(companyId)}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      isSelected ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-slate-900">{vendor.company_name || companyId}</p>
                        <p className="text-xs text-slate-500">{vendor.state_names || t('No region', 'لا توجد منطقة')}</p>
                      </div>
                      {isSelected && <CheckCircle className="text-blue-500" size={18} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!loadingData && step === 2 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold text-slate-800">{t('Select Products', 'حدد المنتجات')}</h2>
              <button
                onClick={handleSelectAllProducts}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                {t('Select all', 'تحديد الكل')}
              </button>
            </div>

            <input
              type="text"
              placeholder={t('Search products', 'بحث عن المنتجات')}
              value={searchProduct}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchProduct(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredProducts.map((product: Product) => (
                <div key={product.id} className="flex items-center gap-4 p-4 bg-white rounded-xl border">
                  <div className="w-16 h-16 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-slate-400">No Image</span>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900">{product.name}</p>
                    <p className="text-xs text-slate-500">{product.companyName}</p>
                    <p className="text-sm text-slate-800 mt-1">{product.price.toFixed(2)} SAR</p>
                  </div>
                  <button
                    onClick={() => handleProductAdd(product)}
                    className="px-3 py-2 bg-blue-600 text-white rounded-lg text-xs"
                  >
                    {t('Add', 'إضافة')}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {!loadingData && step === 3 && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-slate-800">{t('Quotation Details', 'تفاصيل عرض السعر')}</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input type="text" placeholder={t('Buyer Name', 'اسم المشتري')} value={buyerName} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBuyerName(e.target.value)} className="w-full px-4 py-2 border rounded-lg" />
              <input type="text" placeholder={t('Buyer Phone', 'هاتف المشتري')} value={buyerPhone} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBuyerPhone(e.target.value)} className="w-full px-4 py-2 border rounded-lg" />
              <input type="text" placeholder={t('Sales Name', 'اسم مندوب المبيعات')} value={salesName} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSalesName(e.target.value)} className="w-full px-4 py-2 border rounded-lg" />
              <input type="text" placeholder={t('Sales Phone', 'هاتف مندوب المبيعات')} value={salesPhone} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSalesPhone(e.target.value)} className="w-full px-4 py-2 border rounded-lg" />
            </div>

            <div className="bg-white rounded-xl border p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-800">{t('Selected Products', 'المنتجات المختارة')}</h3>
                <span className="text-sm text-slate-500">{selectedProductDetails.length} {t('items', 'عناصر')}</span>
              </div>

              {selectedProductDetails.map((product: Product) => (
                <div key={product.id} className="flex items-center gap-3 border-b pb-3">
                  <div className="flex-1">
                    <p className="font-medium text-slate-900">{product.name}</p>
                    <p className="text-xs text-slate-500">{product.companyName}</p>
                  </div>
                  <input
                    type="number"
                    min={1}
                    value={quantities[product.id] || 1}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleQuantityChange(product.id, e.target.value)}
                    className="w-20 px-2 py-1 border rounded"
                  />
                  <span className="text-sm text-slate-700">{(product.price * (quantities[product.id] || 0)).toFixed(2)} SAR</span>
                  <button onClick={() => handleProductRemove(product.id)} className="text-xs text-red-500">{t('Remove', 'حذف')}</button>
                </div>
              ))}

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={enableExtraDiscount}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEnableExtraDiscount(e.target.checked)}
                  />
                  {t('Apply extra discount', 'تطبيق خصم إضافي')}
                </label>
                {enableExtraDiscount && (
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={extraDiscountPercent}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setExtraDiscountPercent(Number(e.target.value) || 0)}
                    className="w-24 px-2 py-1 border rounded text-sm"
                  />
                )}
              </div>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={includeGrandTotal}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setIncludeGrandTotal(e.target.checked)}
                />
                {t('Include grand total', 'شمل الإجمالي الكبير')}
              </label>

              <div className="flex items-center justify-between font-semibold text-slate-900">
                <span>{t('Subtotal', 'المجموع الفرعي')}</span>
                <span>{subtotal.toFixed(2)} SAR</span>
              </div>
              {enableExtraDiscount && (
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>{t('Discounted total', 'المجموع مع الخصم')}</span>
                  <span>{discountedTotal.toFixed(2)} SAR</span>
                </div>
              )}
            </div>
          </div>
        )}

        {showAlert && (
          <div className="mt-6 bg-red-50 border-l-4 border-red-500 p-4 rounded-md">
            <p className="text-red-800">{alertMessage}</p>
          </div>
        )}

        {!loadingData && (
          <div className="flex gap-4 mt-8">
            {step > 1 && (
              <button onClick={handleBack} className="px-6 py-3 bg-slate-300 text-slate-900 rounded-lg hover:bg-slate-400 font-semibold flex items-center gap-2">
                <ArrowLeft size={20} /> {t('Back', 'رجوع')}
              </button>
            )}
            {step < 3 && (
              <button onClick={handleNext} className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold flex items-center gap-2">
                {t('Next', 'التالي')} <ArrowRight size={20} />
              </button>
            )}
            {step === 3 && (
              <button onClick={handleDownloadPDF} disabled={loadingPDF} className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold disabled:opacity-50 flex items-center gap-2">
                <Download size={20} /> {loadingPDF ? t('Generating...', 'جاري الإنشاء...') : t('Download PDF', 'تحميل PDF')}
              </button>
            )}
          </div>
        )}
      </div>

      <div id="quotation-preview" className="hidden">
        <div className="p-8 text-black bg-white">
          <h2 className="text-2xl font-bold mb-2">{t('Quotation', 'عرض السعر')}</h2>
          <p>{t('Buyer', 'المشتري')}: {buyerName}</p>
          <p>{t('Buyer Phone', 'هاتف المشتري')}: {buyerPhone}</p>
          <p>{t('Sales Rep', 'مندوب المبيعات')}: {salesName}</p>
          <p>{t('Sales Phone', 'هاتف مندوب المبيعات')}: {salesPhone}</p>

          <table className="w-full mt-6 text-sm" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ borderBottom: '1px solid #ddd', textAlign: 'left', padding: '6px' }}>{t('Product', 'المنتج')}</th>
                <th style={{ borderBottom: '1px solid #ddd', textAlign: 'left', padding: '6px' }}>{t('Vendor', 'البائع')}</th>
                <th style={{ borderBottom: '1px solid #ddd', textAlign: 'right', padding: '6px' }}>{t('Qty', 'الكمية')}</th>
                <th style={{ borderBottom: '1px solid #ddd', textAlign: 'right', padding: '6px' }}>{t('Price', 'السعر')}</th>
                <th style={{ borderBottom: '1px solid #ddd', textAlign: 'right', padding: '6px' }}>{t('Total', 'المجموع')}</th>
              </tr>
            </thead>
            <tbody>
              {selectedProductDetails.map((product: Product) => (
                <tr key={product.id}>
                  <td style={{ padding: '6px', borderBottom: '1px solid #eee' }}>{product.name}</td>
                  <td style={{ padding: '6px', borderBottom: '1px solid #eee' }}>{product.companyName}</td>
                  <td style={{ padding: '6px', borderBottom: '1px solid #eee', textAlign: 'right' }}>{quantities[product.id] || 1}</td>
                  <td style={{ padding: '6px', borderBottom: '1px solid #eee', textAlign: 'right' }}>{product.price.toFixed(2)}</td>
                  <td style={{ padding: '6px', borderBottom: '1px solid #eee', textAlign: 'right' }}>{(product.price * (quantities[product.id] || 0)).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 text-right">
            <p>{t('Subtotal', 'المجموع الفرعي')}: {subtotal.toFixed(2)} SAR</p>
            {enableExtraDiscount && (
              <p>{t('Discounted total', 'المجموع مع الخصم')}: {discountedTotal.toFixed(2)} SAR</p>
            )}
            {includeGrandTotal && (
              <p className="font-bold">{t('Grand Total', 'الإجمالي النهائي')}: {discountedTotal.toFixed(2)} SAR</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuotationGenerator;

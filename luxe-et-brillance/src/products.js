// Catalogue et contact. Les photos viennent du compte Instagram (captures découpées).
// price: en dinars (DA). null = « السعر في الـ DM » (prix donné en message).

export const CONTACT = {
  instagram: 'luxe_et__brillance',
  city: 'الجزائر',
};

export const CATEGORIES = [
  { id: 'all', ar: 'الكل' },
  { id: 'parures', ar: 'أطقم وقلائد', fr: 'Parures & colliers' },
  { id: 'bracelets', ar: 'أساور', fr: 'Bracelets' },
  { id: 'mains', ar: 'شان دو مان وخواتم', fr: 'Chaînes de main & bagues' },
  { id: 'box', ar: 'بوكسات هدايا', fr: 'Coffrets cadeaux' },
];

export const PRODUCTS = [
  { id: 'p01', cat: 'parures', name: 'Parure Argentée Fleur', ar: 'طقم فضي بوردة: قلادة، حلق، خاتم وأسورة', tag: 'Parure', price: null },
  { id: 'p02', cat: 'parures', name: 'Parure Perles & Fleur Dorée', ar: 'طقم جوهر بوردة ذهبية، ناعم وخفيف', tag: 'Parure', price: null },
  { id: 'p03', cat: 'parures', name: 'Collier Fleurs Lilas', ar: 'قلادة موف بورود كبار، للأعراس والمناسبات', tag: 'Fait main', price: null },
  { id: 'p04', cat: 'parures', name: 'Collier Cristal Bordeaux', ar: 'قلادة كريستال بوردو بميدالية ذهبية', tag: 'Fait main', price: null },
  { id: 'p05', cat: 'parures', name: 'Parure Louis Traditionnelle', ar: 'طقم اللويز التقليدي: قلادة، حلق ومحزمة', tag: 'Traditionnel', price: null },
  { id: 'p06', cat: 'parures', name: 'Ras-du-cou Louis & Perles', ar: 'قلادة قصيرة باللويز والجوهر، تراث بلمسة عصرية', tag: 'Traditionnel', price: null },
  { id: 'p07', cat: 'parures', name: 'Sautoir Perles & Médaillon', ar: 'سوتوار جوهر بميدالية وقطرات جوهر', tag: 'Vintage', price: null },
  { id: 'p08', cat: 'parures', name: 'Collier Nacre & Pierres', ar: 'قلادة بالنكر والحجر الطبيعي، تجي مليحة على كل لبسة', tag: 'Fait main', price: null },
  { id: 'p09', cat: 'parures', name: 'Collier Quartz Rose', ar: 'قلادة الكوارتز الروز، رقيقة ومليحة', tag: 'Pierres', price: null },
  { id: 'p10', cat: 'parures', name: 'Parure Torsadée Lilas', ar: 'طقم مفتول موف وذهبي بميدالية', tag: 'Parure', price: null },
  { id: 'p11', cat: 'parures', name: 'Collier Cristal Argent', ar: 'قلادة كريستال فضية بوردة لامعة', tag: 'Fait main', price: null },
  { id: 'p12', cat: 'bracelets', name: 'Bracelets Turquoise', ar: 'أساور تركواز وأخضر بلمسة ذهبية', tag: 'Fait main', price: null },
  { id: 'p13', cat: 'bracelets', name: 'Bracelets Corail Rouge', ar: 'أساور حمرا كي المرجان مع الكريستال', tag: 'Fait main', price: null },
  { id: 'p14', cat: 'bracelets', name: 'Bracelets Bronze à Breloques', ar: 'أساور برونز بالبرلوك والقلوب', tag: 'Fait main', price: null },
  { id: 'p15', cat: 'bracelets', name: 'Bracelets Émeraude & Or', ar: 'أساور خضرا وذهبية بالبرلوك', tag: 'Fait main', price: null },
  { id: 'p16', cat: 'bracelets', name: 'Bracelets Grenat', ar: 'ثلاثي أساور بوردو بالفصوص والمحار', tag: 'Fait main', price: null },
  { id: 'p17', cat: 'mains', name: 'Chaîne de Main Médaille', ar: 'شان دو مان بميدالية، رقيقة وأنيقة', tag: 'Best-seller', price: null },
  { id: 'p18', cat: 'mains', name: 'Chaînes de Main Fleur & Papillon', ar: 'شان دو مان بوردة ولا بفراشة، اختاري الموديل', tag: 'Best-seller', price: null },
  { id: 'p19', cat: 'mains', name: 'Bagues Empilables', ar: 'خواتم تتركب فوق بعضاهم، ذهبي وستراس', tag: 'Stacking', price: null },
  { id: 'p20', cat: 'mains', name: 'Chaîne de Cheville', ar: 'خلخال رقيق بالورود الذهبية', tag: 'Été', price: null },
  { id: 'p21', cat: 'box', name: 'Brosse Perles & Étoile de Mer', ar: 'مشط بالجوهر ونجمة البحر، من بوكس هدية الصيف', tag: 'Box Été', price: null },
  { id: 'p22', cat: 'box', name: 'Beach Box', ar: 'بوكس البحر: مشط، مراية وإكسسوارات، كادو جاهز', tag: 'Box Été', price: null },
];

export const WILAYAS = [
  'أدرار', 'الشلف', 'الأغواط', 'أم البواقي', 'باتنة', 'بجاية', 'بسكرة', 'بشار', 'البليدة', 'البويرة',
  'تمنراست', 'تبسة', 'تلمسان', 'تيارت', 'تيزي وزو', 'الجزائر', 'الجلفة', 'جيجل', 'سطيف', 'سعيدة',
  'سكيكدة', 'سيدي بلعباس', 'عنابة', 'قالمة', 'قسنطينة', 'المدية', 'مستغانم', 'المسيلة', 'معسكر', 'ورقلة',
  'وهران', 'البيض', 'إليزي', 'برج بوعريريج', 'بومرداس', 'الطارف', 'تندوف', 'تيسمسيلت', 'الوادي', 'خنشلة',
  'سوق أهراس', 'تيبازة', 'ميلة', 'عين الدفلى', 'النعامة', 'عين تموشنت', 'غرداية', 'غليزان', 'تيميمون', 'برج باجي مختار',
  'أولاد جلال', 'بني عباس', 'عين صالح', 'عين قزام', 'تقرت', 'جانت', 'المغير', 'المنيعة',
];

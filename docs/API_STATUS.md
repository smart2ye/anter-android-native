# حالة واجهات ANTER Mobile API

آخر مطابقة مصدرية: 30 ديسمبر 2026.
الخادم المرجعي: `smart2ye/ANTER`.
المسار الأساسي: `https://anter-1.onrender.com/api/mobile/v1`.

> هذه الوثيقة تصف المسارات التي ظهرت في مصدر الخادم ومستند `docs/reference/mobile-api-parity.md`. وجود المسار في Git لا يثبت أن النسخة المنشورة على Render تحتوي عليه أو أن التكامل الحي نجح؛ يجب إجراء اختبار فعلي بحساب تجريبي.

## المصادقة والحساب
- `POST /auth/login`, `POST /auth/logout`, `POST /auth/browser/exchange`
- `GET /me`, `GET /devices`, `DELETE /devices/:device_id`
- `GET /users/:username`, `PATCH /me/profile`
- `GET/POST /settings`, `GET /blocked-users`, حظر/إلغاء حظر المستخدمين
- `GET /users/:username/followers`, `GET /users/:username/following`

## الخلاصة والمنشورات
- `GET /feed` — منشورات الحسابات التي يتابعها المستخدم مع منشوراته، مع احترام الإخفاء والخصوصية.
- `POST /posts` — إنشاء منشور نصي أو بصورة.
- `GET /posts/:post_id` — تفاصيل المنشور والتعليقات الأساسية.
- `PATCH /posts/:post_id`, `DELETE /posts/:post_id` — تعديل/حذف المنشور مع تحقق الملكية.
- `POST /posts/:post_id/like` — تبديل التفاعل.
- `GET/POST /posts/:post_id/comments` — قراءة التعليقات وإضافة تعليق أو رد.
- `POST /posts/:post_id/repost` — إعادة النشر.
- `POST /posts/:post_id/hide`, `DELETE /posts/:post_id/hide` — إخفاء/إظهار.
- `POST /posts/:post_id/report` — الإبلاغ.
- `POST /comments/:comment_id/like`, `PATCH/DELETE /comments/:comment_id` — تفاعلات التعليق وتعديله/حذفه.
- تطبيق الهاتف يعرض تعديل/حذف التعليق لصاحبه، ويتيح لصاحب المنشور حذف التعليقات على منشوره، وفق صلاحيات الخادم.

## الاستكشاف والوسائط
- `GET /explore`, `GET /search?q=...`, `GET /hashtags/:tag`
- `GET /videos/reels`, `POST /videos`
- `POST /videos/:video_id/like`, `GET/POST /videos/:video_id/comments`
- تعديل/حذف تعليقات الفيديو، الإعجاب بالتعليق، تسجيل المشاهدة، والإبلاغ عن الفيديو.
- `GET/POST /stories`, `POST /stories/:story_id/view`, `POST /stories/:story_id/react`, `DELETE /stories/:story_id`

## الرسائل والمكالمات
- `GET /conversations`, `GET/POST /conversations/:username/messages`
- نشاط المحادثة والكتابة الآن والكتم والحظر ومسح ذاكرة المساعد.
- إرسال/حذف/إعادة توجيه/الإبلاغ عن الرسائل والمرفقات.
- `GET /calls`, `POST /calls/:username/signal`

## الإشعارات والمزايا الإضافية
- `GET /notifications`, `POST /notifications/read`
- `GET /moments`, `GET /moments/:moment_id`
- `POST /ai/assist`, `GET /ai/summarize/:post_id`
- `GET /year-in-review` ومسارات ملخص العام وبطاقة المشاركة.
- مسارات حراج: المدن، الإعلانات، التفاصيل، النشر، التعديل، الحذف، البيع، التفاعل، التعليقات، البلاغات، التقييم والمحادثات.

## ملاحظات تكامل مهمة
1. التطبيق يستخدم `API_BASE_URL = API_ORIGIN + /api/mobile/v1`; لا تضف بادئة أخرى عند استدعاء `apiRequest`.
2. بعض مسارات الخلاصة والمنشورات والقصص والإشعارات موجودة في `mobile_api.py`، ومسارات التكافؤ الجديدة في `mobile_parity_api.py` و`mobile_interactions_api.py` و`mobile_extras_api.py`.
3. يجب مطابقة شكل JSON الفعلي لكل شاشة؛ أسماء الحقول قد تختلف بين مسار وآخر.
4. يجب اختبار صلاحيات المالك/غير المالك، الخصوصية والحظر، حالات 401/403/404، الرفع متعدد الأجزاء، والاتصال البطيء.
5. لا تعتبر ميزة مكتملة بمجرد وجود الشاشة أو المسار؛ يلزم اختبار تكاملي على الخادم المنشور.

## حالة العمل
- تمت إضافة وصول قائمة خيارات المنشور من بطاقات الخلاصة والاستكشاف والملف الشخصي وملف المستخدم إلى شاشة تفاصيل المنشور، حيث توجد إجراءات التعديل والحذف وإعادة النشر والإخفاء والإبلاغ والمشاركة.
- ما زال نسخ نص المنشور غير متاح كإجراء مستقل.
- ما زال يلزم اختبار كل الإجراءات على الخادم المنشور، والتحقق من إتاحة القائمة في كل موضع وعدم ظهور إجراءات الملكية لغير صاحب المنشور.

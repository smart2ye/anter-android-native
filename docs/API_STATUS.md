# حالة واجهات ANTER Mobile API

تمت مراجعة `app/routes/mobile_api.py` في مستودع الخادم `smart2ye/ANTER`.

## المسارات المؤكدة في الملف
- المصادقة: `POST /auth/login`, `POST /auth/browser/exchange`, `POST /auth/logout`
- الحساب والأجهزة: `GET /me`, `GET /devices`, `DELETE /devices/:device_id`
- جهات الاتصال: `GET /contacts`, `POST /find-friends`, `POST /suggested-follows`
- المستخدمون: `GET /users/:username`, `POST /users/:username/report`
- الخصوصية: `GET/POST /settings`, `GET /blocked-users`, block/unblock
- المحادثات: `GET /conversations`, `GET /conversations/:username/messages`, activity, safety, typing, mute, block, clear assistant memory
- الرسائل: إرسال، مرفقات، حذف، إعادة توجيه، إبلاغ
- المكالمات: `GET /calls`, `POST /calls/:username/signal`

## غير موصول بعد
لم يتم اعتماد وجود Mobile API مخصص للمنشورات/الخلاصة/التعليقات/الإعجابات/القصص/الريلز/الإشعارات/السوق. يجب فحص المسارات الفعلية وطرق المصادقة والاستجابات قبل برمجتها في التطبيق.

## ملاحظة
وجود مسار في الملف لا يعني أن كل حالات الاستخدام اختُبرت على الخادم الحي. يلزم اختبار تكاملي بحساب تجريبي قبل إطلاق التطبيق.

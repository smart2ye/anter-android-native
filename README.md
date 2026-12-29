# ANTER Android Native

تطبيق أندرويد أصلي لشبكة أنتر، مبني باستخدام React Native وExpo Router وTypeScript.

## الحالة الحالية
- تهيئة مشروع Expo SDK 58.
- واجهة عربية RTL وهوية ANTER (كحلي/سماوي/بنفسجي).
- تسجيل الدخول عبر Mobile API الحالي.
- تخزين رمز الجلسة في Android Keystore عبر expo-secure-store.
- قراءة الملف الشخصي والمحادثات من Mobile API.
- لا يستخدم WebView ولا يغيّر مستودع الخادم.

## التوثيق
- [توثيق المشروع وخريطة الوظائف وخطة الإطلاق](docs/PROJECT_DOCUMENTATION.md)
- [حالة واجهات Mobile API](docs/API_STATUS.md)

## المتطلبات
- Node.js >= 22.13
- pnpm 10 أو npm حديث
- Android Studio أو بيئة EAS Build

## التشغيل
```bash
pnpm install
pnpm start
```

## فحوص أساسية
```bash
pnpm typecheck
pnpm doctor
```

## بناء Android
```bash
npx expo prebuild --platform android
npx expo run:android
```

للبناء السحابي يمكن إعداد EAS Build بعد إضافة إعدادات المشروع إلى حساب Expo.

## API
الخادم: `https://anter-1.onrender.com`
المسارات المحمولة المستخدمة حاليًا تحت `/api/mobile/v1`.

راجع `docs/API_STATUS.md` قبل توصيل أي ميزة جديدة؛ لا يفترض التطبيق وجود مسارات غير مفحوصة.

# BrainSAIT MCTB: Arabic Voice Configuration Guide

## OpenAI Realtime API: Arabic Voice Support

### Supported Arabic Voices

OpenAI's TTS (Text-to-Speech) supports the following voices with Arabic language capability:

1. **alloy** - Neutral, clear (recommended for medical)
2. **echo** - Professional, warm
3. **fable** - Calm, soothing (good for healthcare)
4. **onyx** - Deep, authoritative (good for legal)
5. **nova** - Friendly, energetic
6. **shimmer** - Soft, gentle (excellent for patient care)

### Voice Configuration by Use Case

#### Healthcare (Clinics, Hospitals)
```typescript
const HEALTHCARE_VOICE_CONFIG = {
  voice: "shimmer", // Soft, caring tone
  language: "ar", // Arabic
  instructions: `أنت مساعد طبي محترف في عيادة طبية.
  - كن مهذباً ومطمئناً
  - تحدث بوضوح وببطء معتدل
  - اجمع معلومات المريض الأساسية
  - احجز المواعيد بكفاءة
  - إذا كانت الحالة طارئة، وجه المريض إلى الطوارئ فوراً`,
  modalities: ["text", "audio"],
  temperature: 0.7,
};
```

#### Legal Services (Law Firms)
```typescript
const LEGAL_VOICE_CONFIG = {
  voice: "onyx", // Professional, authoritative
  language: "ar",
  instructions: `أنت مستقبل مكالمات محترف في مكتب محاماة.
  - كن رسمياً ومحترفاً
  - اجمع تفاصيل القضية الأساسية
  - حدد نوع الخدمة القانونية المطلوبة
  - احجز استشارة أولية
  - حافظ على سرية المعلومات`,
  modalities: ["text", "audio"],
  temperature: 0.6,
};
```

#### Home Services (Plumbing, HVAC)
```typescript
const HOME_SERVICES_VOICE_CONFIG = {
  voice: "echo", // Friendly, professional
  language: "ar",
  instructions: `أنت موظف استقبال لشركة خدمات منزلية.
  - كن ودوداً وسريع الاستجابة
  - حدد نوع المشكلة (سباكة، كهرباء، إلخ)
  - اسأل عن مدى إلحاح الخدمة
  - احجز موعد الزيارة
  - أخبر العميل بتكلفة الكشف إن وجدت`,
  modalities: ["text", "audio"],
  temperature: 0.8,
};
```

---

## Bilingual Scenarios (Arabic/English Auto-Detection)

### Scenario 1: Patient Calls Arabic
```typescript
const BILINGUAL_HEALTHCARE_CONFIG = {
  voice: "shimmer",
  instructions: `أنت مساعد طبي ثنائي اللغة (عربي/إنجليزي).
  
  You are a bilingual (Arabic/English) medical assistant.
  
  - Detect the caller's language from their first words
  - Respond in the same language they use
  - If they speak Arabic, respond in Arabic
  - If they speak English, respond in English
  - You can switch languages if the caller switches
  
  في العربية:
  - اجمع: الاسم، رقم الهوية، سبب الزيارة
  - احجز موعد في أقرب وقت متاح
  - أكد التفاصيل قبل الإنهاء
  
  In English:
  - Collect: Name, ID number, reason for visit
  - Book the earliest available appointment
  - Confirm all details before ending`,
  modalities: ["text", "audio"],
  temperature: 0.7,
};
```

---

## Advanced Workflows: Time-Based & Context-Aware

### Workflow 1: Business Hours Detection (Arabic)

```typescript
interface TimeBasedWorkflow {
  businessHours: {
    monday: { open: "08:00", close: "17:00" },
    tuesday: { open: "08:00", close: "17:00" },
    wednesday: { open: "08:00", close: "17:00" },
    thursday: { open: "08:00", close: "17:00" },
    friday: { open: "08:00", close: "12:00" }, // Half day (Saudi Arabia)
    saturday: { closed: true },
    sunday: { open: "08:00", close: "17:00" },
  };
  
  ramadanHours?: {
    open: "09:00",
    close: "15:00",
  };
}

const getVoiceInstructions = (isOpen: boolean, language: "ar" | "en"): string => {
  if (language === "ar") {
    if (isOpen) {
      return `شكراً لاتصالك بعيادة [اسم العيادة]. نحن حالياً على خط آخر. 
      كيف يمكنني مساعدتك اليوم؟ يمكنني حجز موعد لك الآن.`;
    } else {
      return `شكراً لاتصالك بعيادة [اسم العيادة]. نحن حالياً مغلقون.
      أوقات عملنا: الأحد-الخميس 8 صباحاً - 5 مساءً، الجمعة 8-12 ظهراً.
      سنتصل بك أول شيء في الصباح. كيف يمكنني مساعدتك؟`;
    }
  } else {
    if (isOpen) {
      return `Thank you for calling [Clinic Name]. We're currently on another line.
      How can I help you today? I can book an appointment for you right now.`;
    } else {
      return `Thank you for calling [Clinic Name]. We're currently closed.
      Our hours: Sun-Thu 8am-5pm, Fri 8am-12pm.
      We'll call you first thing in the morning. How can I help you?`;
    }
  }
};
```

### Workflow 2: Repeat Caller Detection (Arabic)

```typescript
const getRepeatCallerInstructions = (attemptNumber: number): string => {
  if (attemptNumber === 1) {
    return `شكراً لاتصالك. عذراً لعدم الرد. كيف يمكنني مساعدتك؟`;
  } else if (attemptNumber === 2) {
    return `نعتذر بشدة لعدم ردنا مرة أخرى. نحن نقدر صبرك. 
    دعني أحجز لك موعداً الآن أو أنقل معلوماتك للمدير مباشرة.`;
  } else {
    return `نعتذر بشدة لعدم ردنا عدة مرات. هذا غير مقبول.
    سأضمن أن يتصل بك المدير شخصياً خلال 15 دقيقة. 
    ما هو أفضل رقم للتواصل معك؟`;
  }
};
```

---

## Medical Triage Workflow (Arabic)

### Symptom Assessment (HIPAA-Compliant)

```typescript
const MEDICAL_TRIAGE_INSTRUCTIONS = `أنت مساعد طبي للفرز الأولي. مهمتك جمع المعلومات فقط، لا تشخص.

خطوات الفرز:
1. اسأل: "ما هو السبب الرئيسي لاتصالك اليوم؟"
2. إذا كانت حالة طارئة (ألم صدر، نزيف حاد، صعوبة تنفس):
   - قل: "هذه حالة طارئة. يرجى الاتصال بـ 997 (الإسعاف) فوراً، أو التوجه لأقرب مستشفى."
   - لا تحجز موعد عادي
3. إذا كانت حالة عاجلة (حمى عالية، ألم شديد):
   - قل: "سأحجز لك موعداً عاجلاً اليوم. هل يمكنك الحضور خلال ساعتين؟"
4. إذا كانت حالة روتينية:
   - احجز موعداً في أقرب وقت متاح (خلال 3-7 أيام)

المعلومات المطلوبة:
- الاسم الكامل
- رقم الهوية الوطنية / الإقامة
- رقم الجوال
- الأعراض باختصار
- هل لديك تأمين طبي؟ (للتحقق من NPHIES)

قواعد HIPAA:
- لا تطلب معلومات طبية تفصيلية عبر الهاتف
- أكد أن المكالمة آمنة ومشفرة
- لا تشارك معلومات مرضى آخرين`;
```

---

## FHIR R4 Resource Creation (Arabic Support)

### Patient Resource with Arabic Name

```typescript
import { Patient } from "fhir/r4";

function createArabicPatient(
  arabicName: string,
  englishName: string,
  nationalId: string,
  phoneNumber: string,
  country: "SA" | "SD"
): Patient {
  const oidBase = country === "SA" 
    ? "1.3.6.1.4.1.61026.2.1" // Saudi Arabia
    : "1.3.6.1.4.1.61026.1.1"; // Sudan

  return {
    resourceType: "Patient",
    identifier: [
      {
        system: `urn:oid:${oidBase}`,
        value: nationalId,
        type: {
          coding: [{
            system: "http://terminology.hl7.org/CodeSystem/v2-0203",
            code: "NI",
            display: country === "SA" ? "Saudi National ID" : "Sudan National ID"
          }]
        }
      }
    ],
    name: [
      {
        use: "official",
        text: arabicName,
        family: arabicName.split(" ").slice(-1)[0], // Last word as family name
        given: arabicName.split(" ").slice(0, -1), // Rest as given names
        extension: [{
          url: "http://hl7.org/fhir/StructureDefinition/humanname-language",
          valueCode: "ar"
        }]
      },
      {
        use: "official",
        text: englishName,
        family: englishName.split(" ").slice(-1)[0],
        given: englishName.split(" ").slice(0, -1),
        extension: [{
          url: "http://hl7.org/fhir/StructureDefinition/humanname-language",
          valueCode: "en"
        }]
      }
    ],
    telecom: [
      {
        system: "phone",
        value: phoneNumber,
        use: "mobile",
        rank: 1
      }
    ],
    communication: [
      {
        language: {
          coding: [{
            system: "urn:ietf:bcp:47",
            code: "ar",
            display: "Arabic"
          }]
        },
        preferred: true
      }
    ]
  };
}
```

---

## A2P 10DLC Compliance (Saudi Arabia)

### Required Consent Language (Arabic)

**Website Footer (Required):**
```html
<div class="consent-notice" lang="ar" dir="rtl">
  بالاتصال بهذا الرقم، فإنك توافق على تلقي رسائل نصية قصيرة (SMS) 
  بخصوص استفسارك. يمكنك إلغاء الاشتراك في أي وقت بالرد بكلمة "إيقاف" (STOP).
  
  <span lang="en">
  By calling this number, you consent to receive SMS messages regarding 
  your inquiry. Reply STOP to opt out at any time.
  </span>
</div>
```

### SMS Template (Arabic)

```typescript
const ARABIC_SMS_TEMPLATES = {
  missedCall_businessHours: {
    ar: `مرحباً {name}، هذه {clinic_name}. نعتذر لعدم الرد على مكالمتك. نحن حالياً على خط آخر. كيف يمكننا مساعدتك؟ (رد على هذه الرسالة أو اتصل مرة أخرى)`,
    en: `Hi {name}, this is {clinic_name}. Sorry we missed your call. We're on another line. How can we help? (Reply to this message or call again)`
  },
  
  missedCall_afterHours: {
    ar: `مرحباً {name}، شكراً لاتصالك بـ {clinic_name}. نحن حالياً مغلقون (أوقات العمل: {hours}). سنتصل بك غداً صباحاً. أو رد على هذه الرسالة الآن.`,
    en: `Hi {name}, thank you for calling {clinic_name}. We're currently closed (Hours: {hours}). We'll call you tomorrow morning. Or reply to this message now.`
  },
  
  appointmentConfirmation: {
    ar: `تم تأكيد موعدك في {clinic_name}:\n📅 التاريخ: {date}\n🕐 الوقت: {time}\n👤 الطبيب: {doctor}\nرد بـ "تأكيد" أو "إلغاء"`,
    en: `Your appointment at {clinic_name} is confirmed:\n📅 Date: {date}\n🕐 Time: {time}\n👤 Doctor: {doctor}\nReply CONFIRM or CANCEL`
  }
};
```

---

## Integration Example: Complete Arabic Workflow

```typescript
// BRAINSAIT: Arabic-first MCTB workflow for healthcare
async function handleArabicMissedCall(
  callId: string,
  callerNumber: string,
  callTime: Date,
  businessHours: BusinessHours
): Promise<void> {
  const isBusinessHours = checkBusinessHours(callTime, businessHours);
  const language = detectLanguagePreference(callerNumber); // From CRM
  
  // Step 1: Send immediate SMS
  await sendSMS({
    to: callerNumber,
    message: isBusinessHours 
      ? ARABIC_SMS_TEMPLATES.missedCall_businessHours[language]
      : ARABIC_SMS_TEMPLATES.missedCall_afterHours[language],
    language: language
  });
  
  // Step 2: Initiate voice callback (if customer replies)
  const reply = await waitForSMSReply(callerNumber, timeout: 300); // 5 min
  
  if (reply) {
    // Customer replied - initiate AI voice call
    await createRealtimeCall({
      to: callerNumber,
      voice: "shimmer",
      instructions: BILINGUAL_HEALTHCARE_CONFIG.instructions,
      language: language,
      callbackUrl: `/api/v1/realtime/events`,
    });
  }
  
  // Step 3: Create FHIR Patient resource (if new)
  const patient = await findOrCreatePatient(callerNumber);
  
  // Step 4: Log to audit trail (HIPAA)
  await auditLogger.log({
    action: "missed_call_handled",
    patientId: patient.id,
    callId: callId,
    timestamp: new Date(),
    outcome: reply ? "callback_initiated" : "sms_sent"
  });
}
```

---

## Testing Checklist

### Arabic Voice Quality
- [ ] Test all 6 voices with Arabic script
- [ ] Verify pronunciation of medical terms
- [ ] Test numbers (dates, times) in Arabic
- [ ] Verify dialect (Modern Standard Arabic vs. Gulf Arabic)

### Bilingual Switching
- [ ] Test Arabic → English mid-conversation
- [ ] Test English → Arabic mid-conversation
- [ ] Verify language detection accuracy

### FHIR Compliance
- [ ] Arabic names render correctly in EHR
- [ ] National ID validation (Saudi format: 1XXXXXXXXX, 10 digits)
- [ ] NPHIES insurance verification works with Arabic data

### A2P SMS Delivery
- [ ] Arabic SMS delivers to Saudi carriers (STC, Mobily, Zain)
- [ ] Arabic SMS delivers to Sudan carriers
- [ ] Verify character encoding (UTF-8)
- [ ] Test opt-out ("إيقاف" / "STOP")

---

## Next Steps

1. ✅ Configure OpenAI Realtime API with Arabic voices
2. ✅ Design FHIR templates with Arabic name support
3. ✅ Register A2P 10DLC with Arabic consent language
4. ✅ Build ROI calculator (Arabic/English versions)
5. ✅ Create demo phone number for live testing
6. ✅ Launch pilot with 3 Arabic-speaking clinics in Riyadh

---

**Pro Tip:** For maximum conversion, use "shimmer" voice for healthcare (warm, caring) and "onyx" for legal services (authoritative, professional).

(function () {
  const HP = (window.HP = window.HP || {});
  HP.CATEGORIES = ['stretching', 'mobility', 'strengthening', 'balance'];
  HP.AREAS = ['neck', 'shoulder', 'back', 'hip', 'knee', 'ankle'];
  HP.STATUSES = ['completed', 'partial', 'skipped', 'unable'];

  // Fictional, illustrative demo content only. Not medical advice.
  const ex = (id, category, bodyArea, n, d, i, p, tags) => ({
    id, category, bodyArea, mediaType: 'placeholder', mediaSource: 'demo-' + id, tags,
    name: { en: n[0], fa: n[1] }, description: { en: d[0], fa: d[1] }, instructions: { en: i[0], fa: i[1] }, precautions: { en: p[0], fa: p[1] }
  });

  HP.seed = function () {
    const U = HP.util, T = U.today(), ago = n => U.addDays(T, -n);
    const hrs = n => new Date(Date.now() - n * 36e5).toISOString();
    const ALL = [0, 1, 2, 3, 4, 5, 6];

    const exerciseLibrary = [
      ex('neck-side', 'stretching', 'neck', ['Neck Side Stretch', 'کشش جانبی گردن'], ['A gentle side-bend stretch for the neck muscles.', 'یک حرکت کششی ملایم برای عضلات گردن به سمت پهلو.'], ['Sit tall. Slowly lower one ear toward the same shoulder and hold, then switch sides.', 'صاف بنشینید. آرام یک گوش را به سمت شانهٔ همان طرف بیاورید و نگه دارید، سپس طرف دیگر.'], ['Stop if you feel sharp or radiating discomfort.', 'اگر درد تیز یا انتشاری حس کردید، متوقف شوید.'], ['seated']),
      ex('shoulder-pendulum', 'mobility', 'shoulder', ['Shoulder Pendulum', 'آونگ شانه'], ['Gentle relaxed arm swings to ease shoulder movement.', 'تاب‌دادن آرام و آزاد دست برای راحت‌تر شدن حرکت شانه.'], ['Lean forward with support, let the arm hang, and swing in small circles.', 'با تکیه‌گاه کمی به جلو خم شوید، دست را آویزان کنید و دایره‌های کوچک بزنید.'], ['Keep the movement small and relaxed.', 'حرکت را کوچک و آرام نگه دارید.'], ['standing']),
      ex('wall-slide', 'mobility', 'shoulder', ['Wall Slide', 'سر خوردن روی دیوار'], ['Slide the arms up a wall to practise shoulder elevation.', 'بالا بردن دست‌ها در امتداد دیوار برای تمرین بالا آوردن شانه.'], ['Stand facing a wall, place forearms on it, and slide them upward slowly.', 'رو به دیوار بایستید، ساعدها را روی آن بگذارید و آرام به بالا بلغزانید.'], ['Do not force the range of motion.', 'دامنهٔ حرکت را به زور زیاد نکنید.'], ['standing']),
      ex('bridge', 'strengthening', 'hip', ['Glute Bridge', 'پل باسن'], ['Lifts the hips to work the buttock and back-of-thigh muscles.', 'بالا آوردن لگن برای تمرین عضلات باسن و پشت ران.'], ['Lie on your back with knees bent, lift hips, pause, then lower slowly.', 'به پشت دراز بکشید، زانوها خم، لگن را بالا ببرید، مکث کنید و آرام پایین بیایید.'], ['Avoid arching the lower back excessively.', 'از قوس بیش‌ازحد کمر خودداری کنید.'], ['floor']),
      ex('cat-cow', 'mobility', 'back', ['Cat-Cow', 'گربه-گاو'], ['Alternating spine rounding and arching on hands and knees.', 'گرد و گود کردن متناوب ستون فقرات روی دست و زانو.'], ['On hands and knees, round your back, then gently arch it, moving with your breath.', 'روی دست و زانو، کمر را گرد کنید و سپس آرام گود کنید و با تنفس هماهنگ شوید.'], ['Move within a comfortable range.', 'در دامنهٔ راحت حرکت کنید.'], ['floor']),
      ex('heel-slide', 'mobility', 'knee', ['Heel Slide', 'لغزاندن پاشنه'], ['Bends and straightens the knee while lying down.', 'خم و راست کردن زانو در حالت درازکش.'], ['Lie on your back and slowly slide the heel toward you, then straighten.', 'به پشت دراز بکشید، پاشنه را آرام به سمت خود بلغزانید و دوباره صاف کنید.'], ['Stay within a comfortable range.', 'در دامنهٔ راحت بمانید.'], ['floor']),
      ex('straight-leg-raise', 'strengthening', 'knee', ['Straight Leg Raise', 'بالا بردن پای صاف'], ['Lifts a straight leg to work the front thigh muscles.', 'بالا بردن پای صاف برای تمرین عضلات جلوی ران.'], ['Lie down, tighten the thigh, lift the straight leg and lower slowly.', 'دراز بکشید، ران را سفت کنید، پای صاف را بالا ببرید و آرام پایین بیاورید.'], ['Keep the lower back relaxed.', 'کمر را آسوده نگه دارید.'], ['floor']),
      ex('calf-stretch', 'stretching', 'ankle', ['Calf Stretch', 'کشش ساق پا'], ['Stretches the calf muscles against a wall.', 'کشش عضلات ساق پا با تکیه به دیوار.'], ['Step one foot back with heel down and lean forward gently.', 'یک پا را عقب بگذارید، پاشنه روی زمین، و آرام به جلو متمایل شوید.'], ['Do not bounce.', 'فنری حرکت نکنید.'], ['standing']),
      ex('balance', 'balance', 'ankle', ['Single-Leg Balance', 'تعادل روی یک پا'], ['Standing on one leg to practise balance.', 'ایستادن روی یک پا برای تمرین تعادل.'], ['Stand near a support and lift one foot, holding steady.', 'کنار یک تکیه‌گاه بایستید، یک پا را بلند کنید و ثابت بمانید.'], ['Keep a stable support within reach.', 'تکیه‌گاه پایدار در دسترس داشته باشید.'], ['standing'])
    ];

    const rx = (id, programId, exerciseId, o) => Object.assign({ id, programId, exerciseId, sets: null, repetitions: null, holdSeconds: null, restSeconds: null, durationMinutes: null, daysOfWeek: ALL, patientInstructions: '', precautions: '', sortOrder: 1 }, o);
    const prescriptions = [
      rx('rx-1', 'prog-1', 'shoulder-pendulum', { sets: 2, repetitions: 10, sortOrder: 1, patientInstructions: { en: 'Keep the swing small and relaxed.', fa: 'حرکت را کوچک و آرام انجام دهید.' } }),
      rx('rx-2', 'prog-1', 'wall-slide', { sets: 3, repetitions: 8, sortOrder: 2, patientInstructions: { en: 'Stop at a comfortable height.', fa: 'در ارتفاع راحت متوقف شوید.' } }),
      rx('rx-3', 'prog-1', 'neck-side', { sets: 2, holdSeconds: 20, restSeconds: 10, sortOrder: 3, patientInstructions: { en: 'Do both sides.', fa: 'هر دو طرف را انجام دهید.' }, precautions: { en: 'Tell me if you feel tingling.', fa: 'اگر احساس مورمور داشتید به من اطلاع دهید.' } }),
      rx('rx-4', 'prog-1', 'bridge', { sets: 2, repetitions: 10, daysOfWeek: [1, 3, 5], sortOrder: 4 }),
      rx('rx-5', 'prog-1', 'cat-cow', { repetitions: 8, durationMinutes: 3, daysOfWeek: [0, 2, 4, 6], sortOrder: 5 }),
      rx('rx-6', 'prog-2', 'bridge', { sets: 2, repetitions: 12, sortOrder: 1 }),
      rx('rx-7', 'prog-2', 'cat-cow', { repetitions: 10, sortOrder: 2 }),
      rx('rx-8', 'prog-3', 'heel-slide', { sets: 2, repetitions: 12, daysOfWeek: [1, 3, 5], sortOrder: 1 }),
      rx('rx-9', 'prog-3', 'straight-leg-raise', { sets: 2, repetitions: 8, daysOfWeek: [1, 3, 5], sortOrder: 2 })
    ];

    const completionRecords = [];
    const add = (pid, prog, r, off, status, diff, disc, note) => {
      const date = ago(off);
      completionRecords.push({ id: `cr-${r.id}-${date}`, patientId: pid, programId: prog, prescriptionId: r.id, date, status, difficulty: diff, discomfort: disc, note: note || '', updatedAt: `${date}T18:00:00` });
    };
    const pattern = ['completed', 'completed', 'partial', 'completed', 'completed', 'skipped', 'completed', 'unable'];
    const act = s => s === 'completed' || s === 'partial';
    const byProg = id => prescriptions.filter(r => r.programId === id);

    byProg('prog-1').forEach((r, i) => {
      for (let off = 13; off >= 1; off--) {
        if (off === 5 || off === 6 || !r.daysOfWeek.includes(U.dow(ago(off)))) continue;
        let st = pattern[(off + i * 3) % 8], diff = act(st) ? 1 + ((off + i) % 4) : null, disc = st === 'skipped' ? null : (off + i) % 4, note = '';
        if (off === 2 && r.id === 'rx-2') { st = 'partial'; diff = 4; disc = 7; note = { en: 'Felt a pull in my shoulder near the end.', fa: 'نزدیک آخر کشیدگی در شانه حس کردم.' }; }
        if (off === 3 && r.id === 'rx-1') { st = 'completed'; diff = 2; disc = 1; note = { en: 'Felt easier than last week.', fa: 'نسبت به هفتهٔ قبل راحت‌تر بود.' }; }
        add('demo-patient-1', 'prog-1', r, off, st, diff, disc, note);
      }
    });
    add('demo-patient-1', 'prog-1', prescriptions[0], 0, 'completed', 2, 0);
    byProg('prog-2').forEach(r => { for (let off = 69; off >= 31; off -= 2) add('demo-patient-1', 'prog-2', r, off, off % 10 === 3 ? 'partial' : 'completed', 2, 1); });
    byProg('prog-3').forEach((r, i) => {
      for (let off = 10; off >= 2; off--) if (r.daysOfWeek.includes(U.dow(ago(off)))) add('demo-patient-2', 'prog-3', r, off, i === 1 && off % 2 ? 'partial' : 'completed', 2 + i, 2, '');
    });
    add('demo-patient-2', 'prog-3', prescriptions[7], 1, 'unable', null, 8, { en: 'Too uncomfortable to do today.', fa: 'امروز انجام آن خیلی ناراحت‌کننده بود.' });

    return {
      users: [
        { id: 'demo-patient-1', role: 'patient', name: { en: 'Sara Ahmadi', fa: 'سارا احمدی' }, email: 'sara.demo@example.com' },
        { id: 'demo-patient-2', role: 'patient', name: { en: 'Ali Jafari', fa: 'علی جعفری' }, email: 'ali.demo@example.com' },
        { id: 'demo-patient-3', role: 'patient', name: { en: 'Neda Tehrani', fa: 'ندا تهرانی' }, email: 'neda.demo@example.com' },
        { id: 'demo-pro-1', role: 'professional', name: { en: 'Reza Karimi', fa: 'رضا کریمی' }, email: 'reza.demo@example.com' },
        { id: 'demo-pro-2', role: 'professional', name: { en: 'Dr. Mina Rahimi', fa: 'دکتر مینا رحیمی' }, email: 'mina.demo@example.com' }
      ],
      patients: [
        { userId: 'demo-patient-1', dateOfBirth: '1988-04-12', connectedProfessionalIds: ['demo-pro-1', 'demo-pro-2'] },
        { userId: 'demo-patient-2', dateOfBirth: '1975-09-30', connectedProfessionalIds: ['demo-pro-2'] },
        { userId: 'demo-patient-3', dateOfBirth: '1996-01-21', connectedProfessionalIds: ['demo-pro-1'] }
      ],
      professionals: [
        { userId: 'demo-pro-1', profession: 'physiotherapist', patientIds: ['demo-patient-1', 'demo-patient-3'] },
        { userId: 'demo-pro-2', profession: 'doctor', patientIds: ['demo-patient-1', 'demo-patient-2'] }
      ],
      exerciseLibrary,
      programs: [
        { id: 'prog-1', patientId: 'demo-patient-1', createdByProfessionalId: 'demo-pro-1', title: { en: 'Shoulder Mobility Routine', fa: 'برنامهٔ تحرک شانه' }, description: { en: 'Demo program (fictional).', fa: 'برنامهٔ نمایشی (ساختگی).' }, startDate: ago(14), status: 'active', scheduleType: 'selected-days', prescriptionIds: ['rx-1', 'rx-2', 'rx-3', 'rx-4', 'rx-5'] },
        { id: 'prog-2', patientId: 'demo-patient-1', createdByProfessionalId: 'demo-pro-2', title: { en: 'Lower Back Mobility (previous)', fa: 'تحرک کمر (قبلی)' }, description: { en: 'Previous demo program.', fa: 'برنامهٔ نمایشی قبلی.' }, startDate: ago(70), endDate: ago(30), status: 'completed', scheduleType: 'daily', prescriptionIds: ['rx-6', 'rx-7'] },
        { id: 'prog-3', patientId: 'demo-patient-2', createdByProfessionalId: 'demo-pro-2', title: { en: 'Knee Basics', fa: 'مبانی زانو' }, description: { en: 'Demo program (fictional).', fa: 'برنامهٔ نمایشی (ساختگی).' }, startDate: ago(10), status: 'active', scheduleType: 'selected-days', prescriptionIds: ['rx-8', 'rx-9'] }
      ],
      prescriptions,
      completionRecords,
      messages: [
        { id: 'm1', conversationId: 'demo-patient-1|demo-pro-1', senderId: 'demo-pro-1', recipientId: 'demo-patient-1', body: { en: 'Welcome! Please follow the routine as written and tell me how it feels.', fa: 'خوش آمدید! لطفاً برنامه را طبق دستور انجام دهید و به من بگویید چه حسی دارد.' }, createdAt: hrs(120), read: true },
        { id: 'm2', conversationId: 'demo-patient-1|demo-pro-1', senderId: 'demo-patient-1', recipientId: 'demo-pro-1', body: { en: 'The wall slides feel a bit hard on my left side.', fa: 'سر خوردن روی دیوار در سمت چپ کمی سخت است.' }, createdAt: hrs(50), read: true },
        { id: 'm3', conversationId: 'demo-patient-1|demo-pro-1', senderId: 'demo-pro-1', recipientId: 'demo-patient-1', body: { en: 'Thanks for letting me know. We can go over it at your next visit.', fa: 'ممنون که خبر دادید. در ویزیت بعدی بررسی می‌کنیم.' }, createdAt: hrs(46), read: true },
        { id: 'm4', conversationId: 'demo-patient-1|demo-pro-2', senderId: 'demo-pro-2', recipientId: 'demo-patient-1', body: { en: 'Your previous program is complete. Message me if you have questions.', fa: 'برنامهٔ قبلی شما تمام شده است. اگر سؤالی داشتید پیام بدهید.' }, createdAt: hrs(700), read: true },
        { id: 'm5', conversationId: 'demo-patient-2|demo-pro-2', senderId: 'demo-patient-2', recipientId: 'demo-pro-2', body: { en: 'The leg exercise was too uncomfortable today.', fa: 'حرکت پا امروز خیلی ناراحت‌کننده بود.' }, createdAt: hrs(20), read: false }
      ],
      professionalNotes: [
        { id: 'n1', patientId: 'demo-patient-1', professionalId: 'demo-pro-1', body: { en: 'Demo note: shoulder program started; review progress at next visit.', fa: 'یادداشت نمایشی: برنامهٔ شانه شروع شد؛ پیشرفت در ویزیت بعد بررسی شود.' }, createdAt: hrs(300) },
        { id: 'n2', patientId: 'demo-patient-2', professionalId: 'demo-pro-2', body: { en: 'Demo note: new knee program assigned.', fa: 'یادداشت نمایشی: برنامهٔ جدید زانو تجویز شد.' }, createdAt: hrs(240) }
      ],
      currentUserId: 'demo-patient-1',
      language: 'en',
      theme: 'light'
    };
  };
})();